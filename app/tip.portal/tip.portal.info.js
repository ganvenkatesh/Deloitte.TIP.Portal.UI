(function (context) {
    'use strict';
    angular.module('tip.portal.info', [])
        .constant('TIP_PORTAL_VERSION', '#{BowerVersion}#')
        .run(['TIP_PORTAL_VERSION', function (TIP_PORTAL_VERSION) {
            if (!context.tip) {
                context.tip = {};
            }
            context.tip.portalUI = {version: TIP_PORTAL_VERSION};
        }]);
})(window);
