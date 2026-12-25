import type { createSupabaseServerClient } from '$lib/supabase/server';
import type { User } from '@supabase/supabase-js';

declare global {
	namespace App {
		interface Locals {
			supabase: ReturnType<typeof createSupabaseServerClient>;
			safeGetSession: () => Promise<{
				session: import('@supabase/supabase-js').Session | null;
				user: User | null;
			}>;
		}
		interface PageData {
			user: User | null;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
