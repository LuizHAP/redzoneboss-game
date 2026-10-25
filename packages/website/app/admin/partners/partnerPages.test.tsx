import { beforeEach, describe, expect, it, vi } from 'vitest';

import PartnerApplicationsPage from './applications/page';
import PartnersImportPage from './import/page';
import PartnerLinksPage from './links/page';
import PartnersPage from './page';

const verifyAdmin = vi.fn();
const reads = {
  countPartners: vi.fn(),
  listProspects: vi.fn(),
  listApplications: vi.fn(),
  listSignupSources: vi.fn(),
  readKnownProspects: vi.fn(),
};
vi.mock('@admin/server/session/verifyAdmin', () => ({ verifyAdmin: () => verifyAdmin() }));
vi.mock('@admin/server/data/countPartners', () => ({
  countPartners: () => reads.countPartners(),
}));
vi.mock('@admin/server/data/listProspects', () => ({
  listProspects: () => reads.listProspects(),
}));
vi.mock('@admin/server/data/listApplications', () => ({
  listApplications: () => reads.listApplications(),
}));
vi.mock('@admin/server/data/listSignupSources', () => ({
  listSignupSources: () => reads.listSignupSources(),
}));
vi.mock('@admin/server/data/readKnownProspects', () => ({
  readKnownProspects: () => reads.readKnownProspects(),
}));
vi.mock('@game/server/db/database', () => ({ getDatabase: () => ({}) }));

const NOT_FOUND = expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
const PAGES = [PartnersPage, PartnerApplicationsPage, PartnerLinksPage, PartnersImportPage];

describe('the partner pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reads.countPartners.mockResolvedValue({ prospects: 3, applications: 1 });
    reads.listProspects.mockResolvedValue(['prospect']);
    reads.listApplications.mockResolvedValue(['application']);
    reads.listSignupSources.mockResolvedValue(['source']);
    reads.readKnownProspects.mockResolvedValue({
      handles: new Set(['marcus']),
      refs: new Map([['marcus-rovere', 'marcus']]),
    });
  });

  it('answer not found to anyone who is not an admin, reading nothing', async () => {
    verifyAdmin.mockResolvedValue(null);

    for (const page of PAGES) await expect(page()).rejects.toEqual(NOT_FOUND);
    for (const read of Object.values(reads)) expect(read).not.toHaveBeenCalled();
  });

  it('give an admin each tab with its rows and the counts', async () => {
    verifyAdmin.mockResolvedValue({ userId: 'a', email: 'owner@example.com', name: null });

    const [pipeline, applications, links] = await Promise.all([
      PartnersPage(),
      PartnerApplicationsPage(),
      PartnerLinksPage(),
    ]);

    for (const [page, rows] of [
      [pipeline, ['prospect']],
      [applications, ['application']],
      [links, ['source']],
    ] as const) {
      expect(page.props.counts).toEqual({ prospects: 3, applications: 1 });
      expect(page.props.children.props.rows).toEqual(rows);
    }
  });

  it('hand the paste page the stored handles and links', async () => {
    verifyAdmin.mockResolvedValue({ userId: 'a', email: 'owner@example.com', name: null });

    expect((await PartnersImportPage()).props).toEqual({
      known: { handles: ['marcus'], refs: [['marcus-rovere', 'marcus']] },
    });
  });
});
