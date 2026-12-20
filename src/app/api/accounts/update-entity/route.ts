import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
// BANKBOOK-01 (2026-12-20): a bank account's book is one of BOOK_WORDS' keys — the books' own list (personal · sole_prop · trading).
import { isBookKey } from '@/lib/books/bookKeys';

export async function POST(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } }
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { accountId, entityType } = await request.json();
    if (!accountId || !entityType) {
      return NextResponse.json({ error: 'Missing accountId or entityType' }, { status: 400 });
    }

    if (!isBookKey(entityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 });
    }

    // SECURITY: Only update accounts belonging to this user
    const account = await prisma.accounts.findFirst({
      where: { id: accountId, userId: user.id }
    });

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    await prisma.accounts.update({
      where: { id: accountId },
      data: { entityType }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating entity type:', error);
    return NextResponse.json({ error: 'Failed to update entity type' }, { status: 500 });
  }
}
