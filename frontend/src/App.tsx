import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { Layout } from './components/Layout'
import { AnalisePage } from './pages/AnalisePage'
import { ChatPage } from './pages/ChatPage'
import { ClustersPage } from './pages/ClustersPage'
import { HomePage } from './pages/HomePage'
import { MapaCalorPage } from './pages/MapaCalorPage'
import { MapaClustersPage } from './pages/MapaClustersPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="analise" element={<AnalisePage />} />
          <Route path="clusters" element={<ClustersPage />} />
          <Route path="mapa-clusters" element={<MapaClustersPage />} />
          <Route path="mapa" element={<MapaCalorPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
