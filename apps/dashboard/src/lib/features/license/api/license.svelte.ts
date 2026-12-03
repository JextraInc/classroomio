import { PUBLIC_IS_SELFHOSTED } from '$env/static/public';
import type { AccountOrg } from '$features/app/types';
import {
  getActivePlanName,
  getLicenseFeaturesForPlan,
  LICENSE_FEATURE_IDS,
  type LicenseFeatureId
} from '@cio/utils/license';

class LicenseApi {
  features = $state<LicenseFeatureId[]>([]);
  isResolved = $state(false);

  setFeatures(features: string[] = []) {
    this.features = this.sanitize(features);
    this.isResolved = true;
  }

  syncFromAccount(instanceFeatures: string[] = [], org?: Pick<AccountOrg, 'plans'>) {
    if (PUBLIC_IS_SELFHOSTED === 'true') {
      this.setFeatures(instanceFeatures);
      return;
    }

    this.setFeatures(getLicenseFeaturesForPlan(getActivePlanName(org?.plans)));
  }

  hasAccess(feature: LicenseFeatureId): boolean {
    // Jextra: this build never sends analytics to ClassroomIO (PostHog, Umami, Senja),
    // so it acts as if the "no-tracking" feature is on, even before an account loads.
    if (feature === 'no-tracking') return true;

    return this.features.includes(feature);
  }

  reset() {
    this.features = [];
    this.isResolved = false;
  }

  private sanitize(features: string[]): LicenseFeatureId[] {
    const deduped: LicenseFeatureId[] = [];

    for (const feature of features) {
      if ((LICENSE_FEATURE_IDS as readonly string[]).includes(feature)) {
        const typedFeature = feature as LicenseFeatureId;
        if (!deduped.includes(typedFeature)) {
          deduped.push(typedFeature);
        }
      }
    }

    return deduped;
  }
}

export const licenseApi = new LicenseApi();
