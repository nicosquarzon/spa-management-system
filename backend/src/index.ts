import express from 'express'
import cors from 'cors'
import { specialtyRouter } from './routes/specialty.routes.js'
import { serviceRouter } from './routes/service.routes.js'
import { userRouter } from './routes/user.routes.js'
import { permissionRouter } from './routes/permission.routes.js'
import { permissionGroupRouter } from './routes/permission-group.routes.js'
import { patientRouter } from './routes/patient.routes.js'
import { professionalRouter } from './routes/professional.routes.js'
import { packageRouter } from './routes/package.routes.js'
import { appointmentRouter } from './routes/appointment.routes.js'
import { professionalAvailabilityRouter } from './routes/professional-availability.routes.js'
import { packageBookingRouter } from './routes/package-booking.routes.js'
import { paymentRouter } from './routes/payment.routes.js'
import { paymentWebhookRouter } from './routes/payment-webhook.routes.js'
import { resolutionRouter } from './routes/resolution.routes.js'
import { authRouter } from './routes/auth.routes.js'
import { publicCatalogRouter } from './routes/public-catalog.routes.js'
import { errorMiddleware } from './middlewares/error.middleware.js'

const app = express()
app.use(cors())

app.use(express.json({ limit: '5mb' }))

app.use('/api/auth', authRouter)
app.use('/api/public/catalog', publicCatalogRouter)
app.use('/api/specialties', specialtyRouter)
app.use('/api/services', serviceRouter)
app.use('/api/users', userRouter)
app.use('/api/permissions', permissionRouter)
app.use('/api/permission-groups', permissionGroupRouter)
app.use('/api/patients', patientRouter)
app.use('/api/professionals', professionalRouter)
app.use('/api/packages', packageRouter)
app.use('/api/appointments', appointmentRouter)
app.use('/api/professional-availability', professionalAvailabilityRouter)
app.use('/api/package-bookings', packageBookingRouter)
app.use('/api/payments/webhook', paymentWebhookRouter)
app.use('/api/payments', paymentRouter)
app.use('/api/resolutions', resolutionRouter)
app.use(errorMiddleware)

app.listen(3000, () => {
  console.log('Server runnning on http://localhost:3000/');
  console.log('Documentación en http://localhost:3000/api-docs');
})