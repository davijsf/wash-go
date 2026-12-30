import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'

import Home from './pages/Home'
import Login from './pages/Login'
import MyCarWash from './pages/MyCarWash'
import Register from './pages/Register'
import Services from './pages/Services'
import Bookings from './pages/Bookings'
import Book from './pages/Book'
import MyBookings from './pages/MyBookings'
import MyCars from './pages/MyCars'
import Payments from './pages/Payments'

import OwnerLayout from './components/OwnerLayout'

import Profile from './pages/Profile'
import MyReviews from './pages/MyReviews'
import OwnerReviews from './pages/OwnerReviews'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Home />} />
      </Route>

      <Route element={<ProtectedRoute role="CLIENTE" />}>
        <Route path='/agendar' element={<Book />}/>
        <Route path='/meus-agendamentos' element={<MyBookings />}/>
        <Route path='/meus-carros' element={<MyCars />} />
        <Route path="/meu-perfil" element={<Profile />} />
        <Route path="/avaliacoes" element={<MyReviews />} />
      </Route>

      <Route element={<ProtectedRoute role="DONO" />}>
        <Route
          path="/agendamentos"
          element={
            <OwnerLayout>
              <Bookings />
            </OwnerLayout>
          }
        />
        <Route
          path="/meu-lava-jato"
          element={
            <OwnerLayout>
              <MyCarWash />
            </OwnerLayout>
          }
        />
        <Route
          path="/servicos"
          element={
            <OwnerLayout>
              <Services />
            </OwnerLayout>
          }
        />
        <Route 
          path="/pagamentos" 
          element={<OwnerLayout><Payments /></OwnerLayout>}
        />
        <Route path="/avaliacoes-recebidas" 
          element={<OwnerLayout><OwnerReviews /></OwnerLayout>} />
      </Route>
    </Routes>
  )
}