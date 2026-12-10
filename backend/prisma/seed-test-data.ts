/// <reference types="node" />

import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';

const requiredSeedPassword = (environmentVariable: string) => {
  const password = process.env[environmentVariable];

  if (!password || password.length < 8 || password.length > 128) {
    throw new Error(`${environmentVariable} must be set to a password between 8 and 128 characters`);
  }

  return password;
};

const testGroupNames = {
  patient: 'Paciente - Prueba',
  professional: 'Profesional - Prueba',
  administrator: 'Administrador - Prueba',
} as const;

const seedTestData = async () => {
  const passwords = {
    patient: requiredSeedPassword('SEED_PATIENT_PASSWORD'),
    professional: requiredSeedPassword('SEED_PROFESSIONAL_PASSWORD'),
    administrator: requiredSeedPassword('SEED_ADMIN_PASSWORD'),
  };
  const [patientHash, professionalHash, administratorHash] = await Promise.all([
    hashPassword(passwords.patient),
    hashPassword(passwords.professional),
    hashPassword(passwords.administrator),
  ]);

  const specialty =
    (await prisma.specialty.findUnique({
      where: { name: 'Peluqueria' },
    })) ??
    (await prisma.specialty.create({
      data: {
        name: 'Peluqueria',
        description: 'Especialidad de prueba',
      },
    }));

  const serviceData = {
    name: 'Corte de pelo',
    description: 'Servicio de prueba',
    current_price: 15000,
    specialty_id: specialty.specialty_id,
  };
  const existingService = await prisma.service.findFirst({
    where: {
      name: serviceData.name,
      specialty_id: specialty.specialty_id,
    },
    select: { service_id: true },
  });

  if (!existingService) {
    await prisma.service.create({ data: serviceData });
  }

  const patient = await prisma.person.upsert({
    where: { document_number: 'TEST-PATIENT-0001' },
    create: {
      first_name: 'Paciente',
      last_name: 'Prueba',
      email: 'paciente.test@example.com',
      phone: '555-0101',
      document_number: 'TEST-PATIENT-0001',
      address: 'Dirección de prueba 1',
      birth_date: new Date('1990-01-01T00:00:00.000Z'),
      person_type: 'patient',
    },
    update: {
      first_name: 'Paciente',
      last_name: 'Prueba',
      email: 'paciente.test@example.com',
      phone: '555-0101',
      address: 'Dirección de prueba 1',
      birth_date: new Date('1990-01-01T00:00:00.000Z'),
      person_type: 'patient',
      specialty_id: null,
      license_number: null,
    },
  });

  const professional = await prisma.person.upsert({
    where: { document_number: 'TEST-PROFESSIONAL-0001' },
    create: {
      first_name: 'Profesional',
      last_name: 'Prueba',
      email: 'profesional.test@example.com',
      phone: '555-0102',
      document_number: 'TEST-PROFESSIONAL-0001',
      address: 'Dirección de prueba 2',
      birth_date: new Date('1985-01-01T00:00:00.000Z'),
      license_number: 'TEST-LICENSE-0001',
      person_type: 'professional',
      specialty_id: specialty.specialty_id,
    },
    update: {
      first_name: 'Profesional',
      last_name: 'Prueba',
      email: 'profesional.test@example.com',
      phone: '555-0102',
      address: 'Dirección de prueba 2',
      birth_date: new Date('1985-01-01T00:00:00.000Z'),
      license_number: 'TEST-LICENSE-0001',
      person_type: 'professional',
      specialty_id: specialty.specialty_id,
    },
  });

  const patientGroup = await prisma.permissionGroup.upsert({
    where: { name: testGroupNames.patient },
    create: {
      name: testGroupNames.patient,
      description: 'Grupo de prueba para pacientes',
    },
    update: { description: 'Grupo de prueba para pacientes', active: true },
  });
  const professionalGroup = await prisma.permissionGroup.upsert({
    where: { name: testGroupNames.professional },
    create: {
      name: testGroupNames.professional,
      description: 'Grupo de prueba para profesionales',
    },
    update: { description: 'Grupo de prueba para profesionales', active: true },
  });
  const administratorGroup = await prisma.permissionGroup.upsert({
    where: { name: testGroupNames.administrator },
    create: {
      name: testGroupNames.administrator,
      description: 'Grupo de prueba para administradores',
    },
    update: { description: 'Grupo de prueba para administradores', active: true },
  });

  await Promise.all([
    prisma.user.upsert({
      where: { username: 'paciente.test' },
      create: {
        username: 'paciente.test',
        password: patientHash,
        group_id: patientGroup.group_id,
        person_id: patient.person_id,
      },
      update: {
        password: patientHash,
        active: true,
        group_id: patientGroup.group_id,
        person_id: patient.person_id,
      },
    }),
    prisma.user.upsert({
      where: { username: 'profesional.test' },
      create: {
        username: 'profesional.test',
        password: professionalHash,
        group_id: professionalGroup.group_id,
        person_id: professional.person_id,
      },
      update: {
        password: professionalHash,
        active: true,
        group_id: professionalGroup.group_id,
        person_id: professional.person_id,
      },
    }),
    prisma.user.upsert({
      where: { username: 'administrador.test' },
      create: {
        username: 'administrador.test',
        password: administratorHash,
        group_id: administratorGroup.group_id,
        person_id: null,
      },
      update: {
        password: administratorHash,
        active: true,
        group_id: administratorGroup.group_id,
        person_id: null,
      },
    }),
  ]);

  console.log('Datos de prueba creados o actualizados.');
  console.log('Usuarios: paciente.test, profesional.test, administrador.test.');
  console.log('Las contraseñas se configuran mediante variables de entorno y no se muestran.');
};

seedTestData()
  .catch((error: unknown) => {
    console.error('No se pudieron cargar los datos de prueba', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
