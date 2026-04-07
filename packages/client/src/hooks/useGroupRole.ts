import { useState, useEffect } from 'react';
import { getGroup, MemberRole } from '../api/groupApi.js';
import { useAuth } from './useAuth.js';

export function useGroupRole(groupId: string | undefined): MemberRole | null {
  const { user } = useAuth();
  const [role, setRole] = useState<MemberRole | null>(null);

  useEffect(() => {
    if (!groupId || !user) return;
    getGroup(groupId)
      .then(({ group }) => {
        const member = group.members.find((m) => m.userId === user.id);
        setRole(member?.role ?? null);
      })
      .catch(() => setRole(null));
  }, [groupId, user]);

  return role;
}
