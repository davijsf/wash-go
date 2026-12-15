import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import MyCarWash from './pages/MyCarWash'
import Register from './pages/Register'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Home />} />
      </Route>

      <Route element={<ProtectedRoute role="DONO" />}>
        <Route path="/meu-lava-jato" element={<MyCarWash />} />
      </Route>
    </Routes>
  )
}
