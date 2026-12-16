
export interface DemoAccount {
  id: number
  name: string
  email: string
  password: string
  role: 'System Administrator' | 'User'
  address?: string
  mobileNumber?: string
  birthDate?: string
}

// Temporary in-memory accounts for the NexusBank frontend demo.
export const demoUsers: DemoAccount[] = [
  {
    id: 1,
    name: 'Ashley Shanne',
    email: 'ashley@nexusbank.demo',
    password: 'Nexus123!',
    role: 'User'
  },
  {
    id: 2,
    name: 'John Doe',
    email: 'john@nexusbank.demo',
    password: 'Nexus123!',
    role: 'User'
  },
  {
    id: 3,
    name: 'Maria Cruz',
    email: 'maria@nexusbank.demo',
    password: 'Nexus123!',
    role: 'User'
  },
  {
    id: 4,
    name: 'Carlo Reyes',
    email: 'carlo@nexusbank.demo',
    password: 'Nexus123!',
    role: 'User'
  },
  {
    id: 99,
    name: 'NexusBank Administrator',
    email: 'admin@nexusbank.demo',
    password: 'Admin123!',
    role: 'System Administrator'
  },
  {
    id: 100,
    name: 'NexusBank Administrator 2',
    email: 'admin2@nexusbank.demo',
    password: 'Admin123!',
    role: 'System Administrator'
  },
  {
    id: 101,
    name: 'NexusBank Administrator 3',
    email: 'admin3@nexusbank.demo',
    password: 'Admin123!',
    role: 'System Administrator'
  },
  {
    id: 102,
    name: 'NexusBank Administrator 4',
    email: 'admin4@nexusbank.demo',
    password: 'Admin123!',
    role: 'System Administrator'
  }
]

export function getNextUserId() {
  return demoUsers.reduce(
    (highest, user) => Math.max(highest, user.id),
    0
  ) + 1
}