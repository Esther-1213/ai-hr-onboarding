import { AppShell } from '@/components/layout/AppShell'
import { AppStoreProvider, useAppStore } from '@/store/AppStore'
import { ChatView } from '@/views/employee/ChatView'
import { CheckinView } from '@/views/employee/CheckinView'
import { CurriculumView } from '@/views/employee/CurriculumView'
import { HomeView } from '@/views/employee/HomeView'
import { OverviewView } from '@/views/founder/OverviewView'
import { SecurityView } from '@/views/founder/SecurityView'
import { SetupView } from '@/views/founder/SetupView'

function Screen() {
  const { state } = useAppStore()
  if (state.role === 'founder') {
    if (state.founderTab === 'setup') return <SetupView />
    if (state.founderTab === 'security') return <SecurityView />
    return <OverviewView />
  }
  switch (state.employeeTab) {
    case 'chat':
      return <ChatView />
    case 'curriculum':
      return <CurriculumView />
    case 'checkin':
      return <CheckinView />
    default:
      return <HomeView />
  }
}

export default function App() {
  return (
    <AppStoreProvider>
      <AppShell>
        <Screen />
      </AppShell>
    </AppStoreProvider>
  )
}
