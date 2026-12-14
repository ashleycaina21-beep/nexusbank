
export interface DemoAccount {
  id: number
  name: string
  email: string
  password: string
  role: 'System Administrator' | 'User'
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
    id: 99,
    name: 'NexusBank Administrator',
    email: 'admin@nexusbank.demo',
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