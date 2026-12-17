import { Route, Routes, useLocation } from 'react-router-dom'
import { TabBar } from './components/TabBar'
import HuntPage from './pages/HuntPage'
import BattlePage from './pages/BattlePage'
import SlicePage from './pages/SlicePage'
import BasketPage from './pages/BasketPage'
import VictoryPage from './pages/VictoryPage'
import PremiumPage from './pages/PremiumPage'

export default function App() {
  // The Slice screen is full-screen (see slice.jpeg): no tab bar, its X button leaves.
  const hideTabs = useLocation().pathname === '/slice'
  return (
    <div className="app-shell">
      <div className="app-content">
        <Routes>
          <Route path="/" element={<HuntPage />} />
          <Route path="/battle" element={<BattlePage />} />
          <Route path="/slice" element={<SlicePage />} />
          <Route path="/basket" element={<BasketPage />} />
          <Route path="/victory" element={<VictoryPage />} />
          <Route path="/premium" element={<PremiumPage />} />
        </Routes>
      </div>
      {!hideTabs && <TabBar />}
    </div>
  )
}
