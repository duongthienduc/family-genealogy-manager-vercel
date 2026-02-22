import { FamilyMember, TreeStats, AuditLog, Role, User, CeremonialEvent } from '../types';

// Admin Token (session token) stored in memory
let adminToken = '';

export const setAdminToken = (token: string) => {
    adminToken = token;
};

interface LoginResponse {
    token: string;
    role: Role;
    username: string;
    userId: string;
}

export const login = async (password: string, username: string = 'admin'): Promise<LoginResponse | null> => {
    try {
        const response = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.token) {
                setAdminToken(data.token);
                // Map DB role string to Enum if needed, though they should match
                const roleStr = data.user?.role;
                // Fallback for legacy 'USER' role to 'READ_ONLY'
                let role = roleStr as Role;
                if (roleStr === 'USER') role = Role.READ_ONLY;

                return {
                    token: data.token,
                    role: role || Role.READ_ONLY,
                    username: data.user?.username,
                    userId: data.user?.id
                };
            }
        }
        return null;
    } catch (e) {
        console.error(e);
        return null;
    }
};

export const validateSession = async (token: string): Promise<{username: string, role: Role, id: string, email?: string, emailVerified?: boolean} | null> => {
    try {
        const response = await fetch('/api/auth', {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const user = await response.json();
            return {
                username: user.username,
                role: user.role as Role,
                id: user.id,
                email: user.email,
                emailVerified: user.emailVerified
            };
        }
        return null;
    } catch (e) {
        console.error("Session validation failed:", e);
        return null;
    }
};

// --- Profile & Account Services ---

export const updateEmail = async (email: string): Promise<void> => {
    const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}` 
        },
        body: JSON.stringify({ email })
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to update email');
    }
};

export const verifyEmail = async (code: string): Promise<void> => {
    const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}` 
        },
        body: JSON.stringify({ code })
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to verify email');
    }
};

// --- User Management Services ---

export const getUsers = async (): Promise<User[]> => {
    try {
        const response = await fetch('/api/users', {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        if (!response.ok) throw new Error('Failed to fetch users');
        return await response.json();
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const createUser = async (user: Omit<User, 'id' | 'createdAt'> & { password: string }): Promise<User> => {
    const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}` 
        },
        body: JSON.stringify(user)
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to create user');
    }
    return await response.json();
};

export const deleteUser = async (id: string): Promise<void> => {
    const response = await fetch(`/api/users?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    
    if (!response.ok) {
         const err = await response.json();
         throw new Error(err.error || 'Failed to delete user');
    }
};

export const changePassword = async (id: string, password: string, currentPassword?: string): Promise<void> => {
    const response = await fetch('/api/users', {
        method: 'PUT',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}` 
        },
        body: JSON.stringify({ id, password, currentPassword })
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to change password');
    }
};

// --- Ceremonial Events Services ---

export const getEvents = async (): Promise<CeremonialEvent[]> => {
    try {
        const response = await fetch('/api/events');
        if (!response.ok) throw new Error('Failed to fetch events');
        return await response.json();
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const saveEvent = async (event: CeremonialEvent): Promise<CeremonialEvent> => {
    const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}` 
        },
        body: JSON.stringify(event)
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to save event');
    }
    return await response.json();
};

export const deleteEvent = async (id: string): Promise<void> => {
    const response = await fetch(`/api/events?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to delete event');
    }
};

// --- Existing Services ---

export const runMigrations = async (): Promise<void> => {
    try {
        console.log("Checking for database migrations...");
        const response = await fetch('/api/setup');
        const result = await response.json();
        if (result.applied && result.applied.length > 0) {
            console.log("Migrations applied:", result.applied);
        } else {
            console.log("Database schema is up to date.");
        }
    } catch (e) {
        console.error("Migration check failed:", e);
        // We don't throw here to avoid blocking login if the migration endpoint itself fails temporarily
    }
};

export const verifyToken = async (token: string): Promise<boolean> => {
    setAdminToken(token);
    return true; 
};

export const getMembers = async (): Promise<FamilyMember[]> => {
  try {
      const response = await fetch('/api/members');
      if (!response.ok) throw new Error('Failed to fetch');
      return await response.json();
  } catch (err) {
      console.error(err);
      return [];
  }
};

export const getAuditLogs = async (): Promise<AuditLog[]> => {
    try {
        const response = await fetch('/api/audit');
        if (!response.ok) throw new Error('Failed to fetch logs');
        return await response.json();
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const saveMember = async (member: FamilyMember): Promise<void> => {
  // 1. Save the main member
  await fetch('/api/members', {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify(member)
  });

  // 2. Handle Reciprocal Relationships locally and send updates
  // Note: ideally this is a backend transaction, but preserving logic here for simplicity
  const allMembers = await getMembers();
  
  // Update Spouses
  if (member.spouseIds && member.spouseIds.length > 0) {
      for (const spouseId of member.spouseIds) {
          const spouse = allMembers.find(m => m.id === spouseId);
          if (spouse && !spouse.spouseIds.includes(member.id)) {
              spouse.spouseIds.push(member.id);
              await fetch('/api/members', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
                  body: JSON.stringify(spouse)
              });
          }
      }
  }

  // Update Father
  if (member.fatherId) {
    const father = allMembers.find(m => m.id === member.fatherId);
    if (father && !father.childrenIds.includes(member.id)) {
        father.childrenIds.push(member.id);
        await fetch('/api/members', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify(father)
        });
    }
  }

  // Update Mother
  if (member.motherId) {
    const mother = allMembers.find(m => m.id === member.motherId);
    if (mother && !mother.childrenIds.includes(member.id)) {
        mother.childrenIds.push(member.id);
        await fetch('/api/members', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify(mother)
        });
    }
  }
};

export const deleteMember = async (id: string): Promise<void> => {
    // 1. Get current state to clean up references
    const members = await getMembers();
    
    // 2. Remove references from other members
    const updates = members.map(m => {
        let changed = false;
        const newSpouses = m.spouseIds.filter(sid => sid !== id);
        if (newSpouses.length !== m.spouseIds.length) changed = true;
        
        const newChildren = m.childrenIds.filter(cid => cid !== id);
        if (newChildren.length !== m.childrenIds.length) changed = true;
        
        let newFather = m.fatherId;
        if (m.fatherId === id) { newFather = undefined; changed = true; }
        
        let newMother = m.motherId;
        if (m.motherId === id) { newMother = undefined; changed = true; }
        
        if (changed) {
            return { ...m, spouseIds: newSpouses, childrenIds: newChildren, fatherId: newFather, motherId: newMother };
        }
        return null;
    }).filter(m => m !== null) as FamilyMember[];

    // 3. Save updates
    for (const m of updates) {
        await fetch('/api/members', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify(m)
        });
    }

    // 4. Delete the target
    await fetch(`/api/member?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
};

export const calculateStats = (members: FamilyMember[]): TreeStats => {
  const totalMembers = members.length;
  const livingMembers = members.filter(m => m.isAlive).length;
  const deceasedMembers = totalMembers - livingMembers;
  
  // Rudimentary generation count (depth search)
  const roots = members.filter(m => !m.fatherId && !m.motherId);
  const getDepth = (id: string, currentDepth: number): number => {
    const member = members.find(m => m.id === id);
    if (!member || member.childrenIds.length === 0) return currentDepth;
    return Math.max(...member.childrenIds.map(childId => getDepth(childId, currentDepth + 1)));
  };
  
  const generations = roots.length > 0 ? Math.max(...roots.map(r => getDepth(r.id, 1))) : 0;

  // Average lifespan
  let totalAge = 0;
  let count = 0;
  members.forEach(m => {
    if (!m.isAlive && m.birthDate && m.deathDate) {
      const start = new Date(m.birthDate).getFullYear();
      const end = new Date(m.deathDate).getFullYear();
      totalAge += (end - start);
      count++;
    }
  });

  return {
    totalMembers,
    livingMembers,
    deceasedMembers,
    generations,
    averageLifespan: count > 0 ? Math.round(totalAge / count) : 0
  };
};

export const exportData = async () => {
  const members = await getMembers();
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(members, null, 2));
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute("href", dataStr);
  downloadAnchorNode.setAttribute("download", "family_tree.json");
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
};