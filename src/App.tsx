import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WardrobeProvider, useWardrobe } from './context/WardrobeContext';
import { AddClothingPage } from './pages/AddClothingPage';
import { AIOutfitStudioPage } from './pages/AIOutfitStudioPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CreateAccountPage } from './pages/CreateAccountPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { LaundryManagerPage } from './pages/LaundryManagerPage';
import { MyWardrobePage } from './pages/MyWardrobePage';
import { OutfitCalendarPage } from './pages/OutfitCalendarPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { SignInPage } from './pages/SignInPage';
import { SmartShoppingPage } from './pages/SmartShoppingPage';
import { SmartTravelPage } from './pages/SmartTravelPage';

function AppRouter() {
  const { route } = useWardrobe();

  if (route === 'signin') return <SignInPage />;
  if (route === 'register') return <CreateAccountPage />;

  return (
    <AppShell>
      {route === 'home' && <HomeDashboardPage />}
      {route === 'wardrobe' && <MyWardrobePage />}
      {route === 'add' && <AddClothingPage />}
      {route === 'studio' && <AIOutfitStudioPage />}
      {route === 'analytics' && <AnalyticsPage />}
      {route === 'calendar' && <OutfitCalendarPage />}
      {route === 'laundry' && <LaundryManagerPage />}
      {route === 'shopping' && <SmartShoppingPage />}
      {route === 'travel' && <SmartTravelPage />}
      {route === 'profile' && <ProfileSettingsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WardrobeProvider>
        <AppRouter />
      </WardrobeProvider>
    </ErrorBoundary>
  );
}
