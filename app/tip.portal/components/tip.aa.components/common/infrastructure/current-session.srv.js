(function () {
    'use strict';

    angular.module('tip.portal.components.aa.current-session', [])
        .factory('tip.portal.components.aa.current-session.current-session-service', CurrentSession);

    CurrentSession.$inject = ['tip.aa.oidc.authService', 'portalConfigManager'];

    function CurrentSession(authService, portalConfigManager) {
        return {
            isTipAdminUser: portalConfigManager.fullAccess,
            isInternalUser: authService.isInternal,
            isExternalUser: !authService.isInternal
        };
    }
})();
