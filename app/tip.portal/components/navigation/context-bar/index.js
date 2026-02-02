(function(){
    'use strict';
    /**
     * @module tipui.core.context-bar
     * @description Context bar component
     * @member tipui.core
     * @namespace tipui.core.context-bar
     */


    angular.module('tip.portal.components.navigation.context-bar',[
        'tipui.core.utility',
        'tipui.core.ui-messaging',
        'tip.portal.components.context-manager'
    ]).run(RunFunction);

    function RunFunction($rootScope, portalNavigation, tipMessageBus) {

        /* Checking on state change context bar state and enabling or disabling it */

        $rootScope.$on('$stateChangeSuccess', function (event, toState, toParams, fromState, fromParams) {
            /*if (tipPortalContextBar.state() === 'enabled' ) {
                tipPortalContextBar.enable();
            } else if (tipPortalContextBar.state() === 'disabled' ) {
                tipPortalContextBar.disable();
            }*/
            tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'navigation.initialized',
                data: {module:portalNavigation.getCurrentModule()}
            })
        });

    }

    RunFunction.$inject = ['$rootScope', 'portalNavigation', 'tipMessageBus'];
})();
