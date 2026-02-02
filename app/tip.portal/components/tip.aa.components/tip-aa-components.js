(function () {
    'use strict';


    angular.module('tip.portal.components.aa', [
        'tip.portal.components.aa.search',
        'tip.portal.components.aa.user-manage',
        'tip.portal.components.aa.role',
        'tip.portal.components.aa.group',
        'tip.portal.components.aa.common-components',
        'tip.portal.components.aa.restrictions-manage',
        'tip.portal.components.aa.service',
        'tip.portal.components.aa.directives',
        'tip.portal.components.aa.provisioning',
        'tip.portal.components.aa.user-reporting',
        'tip.portal.components.aa.user-role-report',
        'tip.portal.components.aa.popup',
        'tip.portal.components.aa.validation',
        'tipui.core'
    ])
    .constant('localProviderId', '232b20d0-9bd3-448e-9f47-485cd53ba539')
    .constant('CIAMProviderId','FFF98F1F-F82D-4593-AE00-5A0E6D936D4F')
    .config(function ($stateProvider, portalConfigProvider) {
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState, {
            url: '/admin',
            template: '<ui-view></ui-view>'
        }).state(adminRootState + '.aa', {
            url: '/aa',
            abstract: true,
            template: '<ui-view></ui-view>'
        });
    })
    .service('tip.portal.components.aa.config-service', [function () {

        var _endPointAa, _endPointTipCore, _endPointCc;

        return {
            init: function (config) {
                _endPointAa = config.endPoints.endPointAa;
                _endPointCc = config.endPoints.endPointCc;
                _endPointTipCore = config.endPoints.endPointTipCore;
            },
            get endPointAa() {
                return _endPointAa;
            },
            get endPointCc() {
                return _endPointCc;
            },
            get endPointTipCore() {
                return _endPointTipCore;
            }
        };
    }]);

})();
