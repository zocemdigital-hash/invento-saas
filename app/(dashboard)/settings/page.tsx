import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AllowNegativeStockSetting } from "@/features/goods-issue/allow-negative-stock-setting";
import { AppearanceSettings } from "@/features/settings/appearance-settings";
import { BusinessProfileSetting } from "@/features/settings/business-profile-setting";
import { CurrencySettings } from "@/features/settings/currency-settings";
import { DemoDataSettings } from "@/features/settings/demo-data-settings";
import { GeneralSettings } from "@/features/settings/general-settings";
import { LanguageSettings } from "@/features/settings/language-settings";
import { NotificationsSettings } from "@/features/settings/notifications-settings";
import { OrganizationSettingsForm } from "@/features/settings/organization-settings-form";
import { SettingsCrudSection } from "@/features/settings/settings-crud-section";
import {
  SettingsSidebar,
  type SettingsNavItem,
} from "@/features/settings/settings-sidebar";
import { UsersSettings } from "@/features/settings/users-settings";
import { TaxRatesSettings } from "@/features/settings/tax-rates-settings";
import { UnitsSettings } from "@/features/settings/units-settings";
import {
  createCategoryAction,
  deleteCategoryAction,
  createWarehouseAction,
  deleteWarehouseAction,
  updateCategoryAction,
  updateWarehouseAction,
} from "@/actions/settings";
import { requireOrganizationId, requireOwnerProfile } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getLocale } from "@/lib/i18n/get-locale";
import { createTranslator } from "@/lib/i18n/translator";
import { listCategories } from "@/services/categories.service";
import {
  getDemoDataStatistics,
  hasDemoData,
} from "@/services/demo-data.service";
import { getOrganizationAllowNegativeStock } from "@/services/goods-issues.service";
import {
  ensureDefaultCatalogSettings,
  getOrganizationSettings,
} from "@/services/organization.service";
import { listTaxRates } from "@/services/tax-rates.service";
import { listUnits } from "@/services/units.service";
import { listOrganizationMembers } from "@/services/organization-members.service";
import { listWarehouses } from "@/services/warehouses.service";

export async function generateMetadata() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);

  return {
    title: t("auth.nav.settings"),
  };
}

export default async function SettingsPage() {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  const t = createTranslator(dictionary);
  const organizationId = await requireOrganizationId();

  let showDemoSettings = false;
  let demoLoaded = false;
  let demoStatistics = null;
  try {
    await requireOwnerProfile();
    showDemoSettings = true;
    demoLoaded = await hasDemoData(organizationId);
    if (demoLoaded) {
      demoStatistics = await getDemoDataStatistics(organizationId);
    }
  } catch {
    showDemoSettings = false;
  }

  await ensureDefaultCatalogSettings(organizationId);

  const [organization, allowNegativeStock, categories, warehouses, units, taxRates, members] =
    await Promise.all([
      getOrganizationSettings(organizationId),
      getOrganizationAllowNegativeStock(organizationId),
      listCategories(organizationId),
      listWarehouses(organizationId),
      listUnits(organizationId),
      listTaxRates(organizationId),
      listOrganizationMembers(organizationId),
    ]);

  if (!organization) {
    return null;
  }

  const navItems: SettingsNavItem[] = [
    { id: "general", label: t("settings.nav.general") },
    { id: "organization", label: t("settings.nav.organization") },
    { id: "business-profile", label: t("settings.nav.businessProfile") },
    { id: "warehouses", label: t("settings.nav.warehouses") },
    { id: "categories", label: t("settings.nav.categories") },
    { id: "units", label: t("settings.nav.units") },
    { id: "taxes", label: t("settings.nav.taxes") },
    { id: "currencies", label: t("settings.nav.currencies") },
    { id: "users", label: t("settings.nav.users") },
    { id: "notifications", label: t("settings.nav.notifications") },
    { id: "appearance", label: t("settings.nav.appearance") },
    { id: "language", label: t("settings.nav.language") },
    ...(showDemoSettings
      ? [{ id: "demo-data", label: t("settings.nav.demoData"), ownerOnly: true }]
      : []),
    { id: "system", label: t("settings.nav.system") },
  ];

  const crudLabels = {
    add: t("settings.crud.add"),
    edit: t("settings.crud.edit"),
    delete: t("settings.crud.delete"),
    name: t("settings.crud.name"),
    description: t("settings.crud.description"),
    products: t("settings.crud.products"),
    save: t("common.save"),
    cancel: t("common.cancel"),
    confirmDelete: t("settings.crud.confirmDelete"),
    createSuccess: t("settings.crud.createSuccess"),
    updateSuccess: t("settings.crud.updateSuccess"),
    deleteSuccess: t("settings.crud.deleteSuccess"),
    error: t("settings.errors.saveFailed"),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={t("auth.nav.settings")}
        description={t("settings.description")}
      />

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <SettingsSidebar items={navItems} />

        <div className="min-w-0 flex-1 space-y-6">
          <Card id="general" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.general")}</CardTitle>
              <CardDescription>{t("settings.sections.general.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <GeneralSettings
                organization={organization}
                labels={{
                  locale: t("settings.general.defaultLocale"),
                  dateFormat: t("settings.general.dateFormat"),
                  timeFormat: t("settings.general.timeFormat"),
                  timezone: t("settings.general.timezone"),
                  save: t("common.save"),
                  success: t("settings.general.success"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="organization" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.organization")}</CardTitle>
              <CardDescription>{t("settings.sections.organization.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <OrganizationSettingsForm
                organization={organization}
                labels={{
                  name: t("settings.organization.name"),
                  address: t("settings.organization.address"),
                  vatId: t("settings.organization.vatId"),
                  phone: t("settings.organization.phone"),
                  email: t("settings.organization.email"),
                  save: t("common.save"),
                  success: t("settings.organization.success"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="business-profile" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.businessProfile.title")}</CardTitle>
              <CardDescription>{t("settings.businessProfile.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessProfileSetting
                initialType={organization.type}
                labels={{
                  title: t("settings.businessProfile.typeTitle"),
                  description: t("settings.businessProfile.typeDescription"),
                  typeLabel: t("settings.businessProfile.typeLabel"),
                  success: t("settings.businessProfile.success"),
                  error: t("settings.businessProfile.error"),
                  types: {
                    RESTAURANT: t("businessProfile.types.RESTAURANT"),
                    HOTEL: t("businessProfile.types.HOTEL"),
                    CAFE: t("businessProfile.types.CAFE"),
                    BAR: t("businessProfile.types.BAR"),
                    WAREHOUSE: t("businessProfile.types.WAREHOUSE"),
                    RETAIL: t("businessProfile.types.RETAIL"),
                  },
                }}
              />
            </CardContent>
          </Card>

          <Card id="warehouses" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.warehouses")}</CardTitle>
              <CardDescription>{t("settings.sections.warehouses.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsCrudSection
                items={warehouses.map((w) => ({
                  id: w.id,
                  name: w.name,
                  description: w.description,
                  productCount: w._count.products,
                }))}
                labels={crudLabels}
                onCreate={createWarehouseAction}
                onUpdate={updateWarehouseAction}
                onDelete={deleteWarehouseAction}
              />
            </CardContent>
          </Card>

          <Card id="categories" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.categories")}</CardTitle>
              <CardDescription>{t("settings.sections.categories.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsCrudSection
                items={categories.map((c) => ({
                  id: c.id,
                  name: c.name,
                  description: c.description,
                  productCount: c._count.products,
                }))}
                labels={crudLabels}
                onCreate={createCategoryAction}
                onUpdate={updateCategoryAction}
                onDelete={deleteCategoryAction}
              />
            </CardContent>
          </Card>

          <Card id="units" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.units")}</CardTitle>
              <CardDescription>{t("settings.sections.units.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <UnitsSettings
                items={units.map((u) => ({
                  id: u.id,
                  name: u.name,
                  abbreviation: u.abbreviation,
                  isDefault: u.isDefault,
                }))}
                labels={{
                  add: t("settings.crud.add"),
                  edit: t("settings.crud.edit"),
                  delete: t("settings.crud.delete"),
                  name: t("settings.crud.name"),
                  abbreviation: t("settings.units.abbreviation"),
                  default: t("settings.units.default"),
                  save: t("common.save"),
                  cancel: t("common.cancel"),
                  confirmDelete: t("settings.crud.confirmDelete"),
                  createSuccess: t("settings.crud.createSuccess"),
                  updateSuccess: t("settings.crud.updateSuccess"),
                  deleteSuccess: t("settings.crud.deleteSuccess"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="taxes" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.taxes")}</CardTitle>
              <CardDescription>{t("settings.sections.taxes.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <TaxRatesSettings
                items={taxRates}
                labels={{
                  add: t("settings.crud.add"),
                  edit: t("settings.crud.edit"),
                  delete: t("settings.crud.delete"),
                  name: t("settings.crud.name"),
                  rate: t("settings.taxes.rate"),
                  default: t("settings.units.default"),
                  save: t("common.save"),
                  cancel: t("common.cancel"),
                  confirmDelete: t("settings.crud.confirmDelete"),
                  createSuccess: t("settings.crud.createSuccess"),
                  updateSuccess: t("settings.crud.updateSuccess"),
                  deleteSuccess: t("settings.crud.deleteSuccess"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="currencies" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.currencies")}</CardTitle>
              <CardDescription>{t("settings.sections.currencies.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <CurrencySettings
                defaultCurrency={organization.defaultCurrency}
                labels={{
                  currency: t("settings.currencies.default"),
                  save: t("common.save"),
                  success: t("settings.currencies.success"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="users" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.users")}</CardTitle>
              <CardDescription>{t("settings.sections.users.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <UsersSettings
                members={members}
                labels={{
                  name: t("settings.users.name"),
                  email: t("settings.users.email"),
                  role: t("settings.users.role"),
                  joined: t("settings.users.joined"),
                  empty: t("settings.users.empty"),
                  note: t("settings.users.note"),
                  roles: {
                    OWNER: t("settings.users.roles.owner"),
                    MANAGER: t("settings.users.roles.manager"),
                    EMPLOYEE: t("settings.users.roles.employee"),
                  },
                }}
              />
            </CardContent>
          </Card>

          <Card id="notifications" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.notifications")}</CardTitle>
              <CardDescription>{t("settings.sections.notifications.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationsSettings
                lowStockAlertsEnabled={organization.lowStockAlertsEnabled}
                emailNotificationsEnabled={organization.emailNotificationsEnabled}
                labels={{
                  lowStockTitle: t("settings.inventory.lowStockAlerts"),
                  lowStockDescription: t("settings.inventory.lowStockAlertsDescription"),
                  emailTitle: t("settings.notifications.emailTitle"),
                  emailDescription: t("settings.notifications.emailDescription"),
                  lowStockSuccess: t("settings.inventory.lowStockAlertsSuccess"),
                  emailSuccess: t("settings.notifications.emailSuccess"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="appearance" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.appearance")}</CardTitle>
              <CardDescription>{t("settings.sections.appearance.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <AppearanceSettings
                labels={{
                  theme: t("settings.appearance.theme"),
                  light: t("settings.appearance.light"),
                  dark: t("settings.appearance.dark"),
                  system: t("settings.appearance.system"),
                }}
              />
            </CardContent>
          </Card>

          <Card id="language" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.language")}</CardTitle>
              <CardDescription>{t("settings.sections.language.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <LanguageSettings
                currentLocale={locale}
                labels={{
                  description: t("settings.language.description"),
                  language: t("settings.language.label"),
                  success: t("settings.language.success"),
                  error: t("settings.errors.saveFailed"),
                }}
              />
            </CardContent>
          </Card>

          {showDemoSettings && (
            <Card id="demo-data" className="scroll-mt-24">
              <CardHeader>
                <CardTitle>{t("settings.demo.title")}</CardTitle>
                <CardDescription>{t("settings.demo.description")}</CardDescription>
              </CardHeader>
              <CardContent>
                <DemoDataSettings
                  initialHasDemoData={demoLoaded}
                  initialStatistics={demoStatistics}
                  labels={{
                    loadTitle: t("settings.demo.loadTitle"),
                    loadDescription: t("settings.demo.loadDescription"),
                    loadButton: t("settings.demo.loadButton"),
                    clearTitle: t("settings.demo.clearTitle"),
                    clearDescription: t("settings.demo.clearDescription"),
                    clearButton: t("settings.demo.clearButton"),
                    resetTitle: t("settings.demo.resetTitle"),
                    resetDescription: t("settings.demo.resetDescription"),
                    resetButton: t("settings.demo.resetButton"),
                    exportTitle: t("settings.demo.exportTitle"),
                    exportDescription: t("settings.demo.exportDescription"),
                    exportButton: t("settings.demo.exportButton"),
                    statisticsTitle: t("settings.demo.statisticsTitle"),
                    loadedAt: t("settings.demo.loadedAt"),
                    notLoaded: t("settings.demo.notLoaded"),
                    dangerZone: t("settings.demo.dangerZone"),
                    confirmClearTitle: t("settings.demo.confirmClearTitle"),
                    confirmClearDescription: t("settings.demo.confirmClearDescription"),
                    confirmResetTitle: t("settings.demo.confirmResetTitle"),
                    confirmResetDescription: t("settings.demo.confirmResetDescription"),
                    confirm: t("settings.demo.confirm"),
                    cancel: t("common.cancel"),
                    loadSuccess: t("settings.demo.loadSuccess"),
                    clearSuccess: t("settings.demo.clearSuccess"),
                    resetSuccess: t("settings.demo.resetSuccess"),
                    exportSuccess: t("settings.demo.exportSuccess"),
                    importTitle: t("settings.demo.importTitle"),
                    importDescription: t("settings.demo.importDescription"),
                    importButton: t("settings.demo.importButton"),
                    importSuccess: t("settings.demo.importSuccess"),
                    loadError: t("settings.demo.errors.loadFailed"),
                    clearError: t("settings.demo.errors.clearFailed"),
                    resetError: t("settings.demo.errors.resetFailed"),
                    exportError: t("settings.demo.errors.exportFailed"),
                    importError: t("settings.demo.errors.importFailed"),
                    alreadyLoaded: t("settings.demo.alreadyLoaded"),
                    stats: {
                      products: t("settings.demo.stats.products"),
                      suppliers: t("settings.demo.stats.suppliers"),
                      warehouses: t("settings.demo.stats.warehouses"),
                      transactions: t("settings.demo.stats.transactions"),
                      purchaseOrders: t("settings.demo.stats.purchaseOrders"),
                      goodsReceipts: t("settings.demo.stats.goodsReceipts"),
                      goodsIssues: t("settings.demo.stats.goodsIssues"),
                      stockTransfers: t("settings.demo.stats.stockTransfers"),
                      stockCounts: t("settings.demo.stats.stockCounts"),
                      adjustments: t("settings.demo.stats.adjustments"),
                      auditLogs: t("settings.demo.stats.auditLogs"),
                    },
                  }}
                />
              </CardContent>
            </Card>
          )}

          <Card id="system" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>{t("settings.nav.system")}</CardTitle>
              <CardDescription>{t("settings.sections.system.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <AllowNegativeStockSetting
                initialValue={allowNegativeStock}
                labels={{
                  title: t("settings.inventory.allowNegativeStock"),
                  description: t("settings.inventory.allowNegativeStockDescription"),
                  success: t("settings.inventory.allowNegativeStockSuccess"),
                  error: t("goodsIssue.errors.settingsFailed"),
                }}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
