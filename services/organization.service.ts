import type { OrganizationType } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type OrganizationSettings = {
  id: string;
  name: string;
  type: OrganizationType;
  address: string | null;
  phone: string | null;
  email: string | null;
  vatId: string | null;
  defaultCurrency: string;
  defaultLocale: string;
  dateFormat: string;
  timeFormat: string;
  timezone: string;
  emailNotificationsEnabled: boolean;
  lowStockAlertsEnabled: boolean;
  allowNegativeStock: boolean;
};

export async function getOrganizationSettings(
  organizationId: string,
): Promise<OrganizationSettings | null> {
  return prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      type: true,
      address: true,
      phone: true,
      email: true,
      vatId: true,
      defaultCurrency: true,
      defaultLocale: true,
      dateFormat: true,
      timeFormat: true,
      timezone: true,
      emailNotificationsEnabled: true,
      lowStockAlertsEnabled: true,
      allowNegativeStock: true,
    },
  });
}

export async function updateOrganizationDetails(
  organizationId: string,
  data: {
    name: string;
    address?: string;
    phone?: string;
    email?: string;
    vatId?: string;
  },
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      name: data.name.trim(),
      address: data.address?.trim() || null,
      phone: data.phone?.trim() || null,
      email: data.email?.trim() || null,
      vatId: data.vatId?.trim() || null,
    },
  });
}

export async function updateGeneralSettings(
  organizationId: string,
  data: {
    defaultLocale: string;
    dateFormat: string;
    timeFormat: string;
    timezone: string;
  },
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data,
  });
}

export async function updateCurrencySettings(
  organizationId: string,
  defaultCurrency: string,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { defaultCurrency: defaultCurrency.trim().toUpperCase() },
  });
}

export async function updateEmailNotifications(
  organizationId: string,
  enabled: boolean,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { emailNotificationsEnabled: enabled },
  });
}

export async function getOrganizationType(
  organizationId: string,
): Promise<OrganizationType> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { type: true },
  });
  return org?.type ?? "RESTAURANT";
}

export async function getOrganizationProfile(organizationId: string) {
  return getOrganizationSettings(organizationId);
}

export async function updateOrganizationType(
  organizationId: string,
  type: OrganizationType,
): Promise<void> {
  await prisma.organization.update({
    where: { id: organizationId },
    data: { type },
  });
}

export async function ensureDefaultCatalogSettings(
  organizationId: string,
): Promise<void> {
  const unitCount = await prisma.unit.count({ where: { organizationId } });
  if (unitCount === 0) {
    await prisma.unit.createMany({
      data: [
        { organizationId, name: "Piece", abbreviation: "pcs", isDefault: true },
        { organizationId, name: "Kilogram", abbreviation: "kg", isDefault: false },
        { organizationId, name: "Gram", abbreviation: "g", isDefault: false },
        { organizationId, name: "Liter", abbreviation: "l", isDefault: false },
        { organizationId, name: "Milliliter", abbreviation: "ml", isDefault: false },
        { organizationId, name: "Box", abbreviation: "box", isDefault: false },
      ],
    });
  }

  const taxCount = await prisma.taxRate.count({ where: { organizationId } });
  if (taxCount === 0) {
    await prisma.taxRate.createMany({
      data: [
        { organizationId, name: "0% VAT", rate: 0, isDefault: false },
        { organizationId, name: "5% VAT", rate: 5, isDefault: false },
        { organizationId, name: "13% VAT", rate: 13, isDefault: false },
        { organizationId, name: "25% VAT", rate: 25, isDefault: true },
      ],
    });
  }
}
