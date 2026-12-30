import { env } from '$env/dynamic/private';
import { fail, redirect } from '@sveltejs/kit';

import { loginAdmin, setAdminSession } from '$lib/server/auth';
import { getValidationMessage } from '$lib/server/errors';
import { loginFormSchema } from '$lib/server/form-schemas';
import { supabaseAdmin } from '$lib/server/supabase';

import type { Actions } from './$types';

const loginWindowMs = 15 * 60 * 1000;
const loginMaxAttempts = 5;
const failureDelayMs = 800;

// ADMIN_EMAILS：允许进后台的邮箱，多个用英文逗号分隔。留空则谁都进不去后台。
const adminEmails = (env.ADMIN_EMAILS ?? '')
  .split(',')
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const actions: Actions = {
  default: async ({ request, cookies, getClientAddress }) => {
    const parsed = loginFormSchema.safeParse(await request.formData());

    if (!parsed.success) {
      return fail(400, {
        message: getValidationMessage(parsed.error),
        values: {
          email: ''
        }
      });
    }

    const { email, password } = parsed.data;
    const normalized = email.trim().toLowerCase();

    // 白名单之外的邮箱直接拒绝，话术与密码错误完全相同。
    if (!adminEmails.includes(normalized)) {
      await delay(failureDelayMs);

      return fail(400, {
        message: '邮箱或密码错误。',
        values: {
          email
        }
      });
    }

    // 同一 IP 15 分钟内最多试 5 次。数据库报错时放行，避免数据库故障导致登录不了。
    let allowed = true;

    try {
      const { data, error } = await supabaseAdmin.rpc('consume_request_rate_limit', {
        p_client_key: `login:${getClientAddress()}`,
        p_max_requests: loginMaxAttempts,
        p_window_seconds: Math.ceil(loginWindowMs / 1000)
      });

      if (error) {
        throw error;
      }

      allowed = data === true;
    } catch (error) {
      console.error('登录限流不可用：', error);
    }

    if (!allowed) {
      return fail(429, {
        message: '尝试次数过多，请 15 分钟后再试。',
        values: {
          email
        }
      });
    }

    const result = await loginAdmin({ email: normalized, password });

    if (!result.ok) {
      await delay(failureDelayMs);

      return fail(400, {
        message: result.message,
        values: {
          email
        }
      });
    }

    setAdminSession(cookies);
    redirect(303, '/admin');
  }
};
