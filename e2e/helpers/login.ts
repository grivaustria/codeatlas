import { expect, type Page } from '@playwright/test';
import { OWNER } from './credentials';

/** Fills the sign-in form; does not wait for the outcome. */
export const fillSignIn = async (page: Page, userName: string, password: string) => {
  await page.goto('/login');
  await page.getByLabel('User name').fill(userName);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
};

/** Signs in as the owner and waits until the app shell offers Sign out. */
export const signIn = async (page: Page) => {
  await fillSignIn(page, OWNER.userName, OWNER.password);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
};

export const signOut = async (page: Page) => {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
};
