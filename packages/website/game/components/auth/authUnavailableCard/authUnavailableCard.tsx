import Link from 'next/link';

import { Button } from '@game/components/ui/button/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import { gamePaths } from '@game/navigation/gamePaths';

export function AuthUnavailableCard() {
  const { common } = getAccountCopy();
  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">{common.unavailableTitle}</CardTitle>
          <CardDescription>{common.unavailableBody}</CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Link href={gamePaths.site}>
            <Button variant="gradient">{common.backHome}</Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
