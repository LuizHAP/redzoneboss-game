import { NextRequest, NextResponse } from 'next/server';

import { cleanCampaign } from '@/lib/campaign/readCampaign';
import { signupOrigin } from '@/lib/campaign/signupOrigin';
import { isPresent } from '@/lib/isPresent';
import { checkRateLimit, getClientIdentifier } from '@/lib/rateLimit';
import { createApiClient } from '@/lib/supabase/api';
import { signupSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (more permissive in development)
    const identifier = getClientIdentifier(request);
    const rateLimit = checkRateLimit(identifier); // Uses environment-based defaults

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: isPresent(rateLimit.message)
            ? rateLimit.message
            : 'Too many requests. Please try again later.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString(),
            'X-RateLimit-Limit': '5',
            'X-RateLimit-Remaining': rateLimit.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimit.resetTime).toISOString(),
          },
        }
      );
    }

    // Parse request body
    const body = (await request.json()) as Record<string, unknown>;

    // Check honey pot first - if filled, it's a bot (silently fail)
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      // Bot detected - return success to avoid revealing the honey pot
      return NextResponse.json(
        { success: true, message: 'Thank you for your interest!' },
        { status: 200 }
      );
    }

    // Validate with Zod
    const validationResult = signupSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: validationResult.error.issues.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        },
        { status: 400 }
      );
    }

    const { name, email } = validationResult.data;
    const origin = signupOrigin(cleanCampaign(body));

    // Detect language from request headers
    const acceptLanguage = request.headers.get('accept-language') ?? '';
    const language = acceptLanguage.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en-US';

    // Get client info for analytics
    const ipAddress = getClientIdentifier(request);
    const userAgent = request.headers.get('user-agent') ?? '';

    // Save to Supabase (using API client without cookies)
    const supabase = createApiClient();

    const { data: signupData, error: dbError } = await supabase
      .from('newsletter_signups')
      .insert({
        email,
        name,
        language,
        ip_address: ipAddress,
        user_agent: userAgent,
        source: origin.source,
        utm_medium: origin.utmMedium,
        utm_campaign: origin.utmCampaign,
        utm_content: origin.utmContent,
      })
      .select()
      .single();

    if (dbError) {
      // Check if it's a duplicate email error
      if (dbError.code === '23505') {
        // Unique constraint violation (duplicate email)
        return NextResponse.json(
          {
            success: true,
            message: 'You are already signed up!',
          },
          {
            status: 200,
            headers: {
              'X-RateLimit-Limit': '5',
              'X-RateLimit-Remaining': rateLimit.remaining.toString(),
              'X-RateLimit-Reset': new Date(rateLimit.resetTime).toISOString(),
            },
          }
        );
      }

      console.error('Database error:', dbError);
      return NextResponse.json(
        {
          error: 'Failed to save signup. Please try again later.',
        },
        { status: 500 }
      );
    }

    console.log('New signup saved:', {
      id: signupData.id,
      email,
      name,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Successfully signed up!',
      },
      {
        status: 200,
        headers: {
          'X-RateLimit-Limit': '5',
          'X-RateLimit-Remaining': rateLimit.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimit.resetTime).toISOString(),
        },
      }
    );
  } catch (error) {
    console.error('Signup API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
