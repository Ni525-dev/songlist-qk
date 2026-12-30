import { env } from '$env/dynamic/private';
import { error, redirect, type Handle } from '@sveltejs/kit';

import { verifyAdminSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.isAdmin = verifyAdminSession(event.cookies);

  const pathname = event.url.pathname;
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLoginPage = pathname === '/admin/login';
  const entryKey = env.ADMIN_ENTRY_KEY ?? '';

  if (isAdminArea && !event.locals.isAdmin) {
    const isLoginSubmit = isLoginPage && event.request.method === 'POST';
    const hasValidKey = isLoginPage && entryKey !== '' && event.url.searchParams.get('k') === entryKey;

    // 未登录访问后台：没带正确密钥时，一律装作页面不存在。
    if (!isLoginSubmit && !hasValidKey) {
      error(404, 'Not found');
    }
  }

  if (isLoginPage && event.locals.isAdmin) {
    redirect(303, '/admin');
  }

  return resolve(event);
};
