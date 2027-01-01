import { isModuleOpen, type ModuleKey } from '../utils/flagRules';
import { useFeatureFlags } from './useFeatureFlags';

/** État d'un module que l'admin peut mettre en pause. */
export const useModule = (module: ModuleKey) => {
    const { flags, loading } = useFeatureFlags();
    return { isOpen: !loading && isModuleOpen(flags, module), isClosed: !loading && !isModuleOpen(flags, module) };
};
