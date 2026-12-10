import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

type PackageServiceInput = {
  service_id: number;
  quantity: number;
};

type PackageData = Pick<
  Prisma.PackageCreateInput,
  'name' | 'description' | 'current_price' | 'session_count' | 'image_url'
>;
type UpdatePackageData = Partial<PackageData>;

const packageInclude = {
  services: {
    include: {
      service: true,
    },
  },
} satisfies Prisma.PackageInclude;

export const packageRepository = {
  findAll() {
    return prisma.package.findMany({
      orderBy: { name: 'asc' },
      include: packageInclude,
    });
  },

  findById(id: number) {
    return prisma.package.findUnique({
      where: { package_id: id },
      include: packageInclude,
    });
  },

  create(data: PackageData, services?: PackageServiceInput[]) {
    return prisma.package.create({
      data: {
        ...data,
        ...(services === undefined
          ? {}
          : {
              services: {
                create: services.map(({ service_id, quantity }) => ({
                  quantity,
                  service: { connect: { service_id } },
                })),
              },
            }),
      },
      include: packageInclude,
    });
  },

  update(id: number, data: UpdatePackageData, services?: PackageServiceInput[]) {
    return prisma.$transaction(async (transaction) => {
      if (Object.keys(data).length > 0) {
        await transaction.package.update({
          where: { package_id: id },
          data,
        });
      }

      if (services !== undefined) {
        await transaction.package_Service.deleteMany({
          where: { package_id: id },
        });

        if (services.length > 0) {
          await transaction.package_Service.createMany({
            data: services.map((service) => ({
              ...service,
              package_id: id,
            })),
          });
        }
      }

      return transaction.package.findUniqueOrThrow({
        where: { package_id: id },
        include: packageInclude,
      });
    });
  },

  delete(id: number) {
    return prisma.package.delete({
      where: { package_id: id },
    });
  },
};
