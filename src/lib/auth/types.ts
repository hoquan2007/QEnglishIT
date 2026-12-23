export type User = {
  id: string;
  email: string;
  created_at: string;
  user_metadata: { full_name: string | null; avatar_url: string | null };
};
