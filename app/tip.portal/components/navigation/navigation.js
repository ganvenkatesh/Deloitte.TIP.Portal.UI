'use strict';

angular.module('tip.portal.components.navigation', [
    'tip.portal.components.navigation.footer',
    'tip.portal.components.navigation.left-menu',
    'tip.portal.components.navigation.top-menu',
    'tip.portal.components.navigation.context-bar'
]).run(function ($rootScope, portalNavigation, tipMessageBus, $state, CONFIG, tipSecurity, portalConfig) {
    var isRedirecting = false;
    var getMenuItemBySref = function (sref) {
        var item = undefined;

        function iterate (obj, sref) {
            for (var key in obj) {
                if (typeof obj[key] === 'object') {
                    iterate(obj[key], sref);
                } else if (key === 'sref' && obj[key] === sref) {
                    item = obj;
                }
            }
        }

        if (angular.isDefined(CONFIG.MODULES[portalConfig.getCurrentModuleID()]) && angular.isDefined(CONFIG.MODULES[portalConfig.getCurrentModuleID()].menu)) {
            iterate(CONFIG.MODULES[portalConfig.getCurrentModuleID()].menu, sref);
        }
        return item;
    };

    $rootScope.$on('$stateChangeSuccess', function (event, toState, toParams, fromState, fromParams) {
        $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
            if (newValue === true) {
                tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'navigation.module.select',
                    data: {module: portalNavigation.getCurrentModule()}
                });
            }
        });

        if(isRedirecting){
            isRedirecting = false;
            return;
        }
        if (toState.name !== 'tip.loading' && toState.name !== 'tip.error' && isRedirecting === false) {
            event.preventDefault();
            isRedirecting = true;
            var menuItem = getMenuItemBySref(toState.name);
            
            if (menuItem && menuItem.permissions) {
                if (!tipSecurity.checkPermissions(getMenuItemBySref(toState.name).permissions)) {
                    $state.go(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE, {status: 403});
                } else {
                    $state.go(toState, toParams);
                }
            } else {
                $state.go(toState, toParams);
            }
        }
    });
});
 