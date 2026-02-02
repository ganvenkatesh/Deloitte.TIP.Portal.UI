(function(){
    'use strict';

    angular.module('tip.portal.components.aa.user-manage')
        .directive('tipAaNonDeloitteUserDetails', ['$stateParams', '$state', '$q', '$templateRequest', 'tipDialogFactory', 'commonConfig',
                'tip.portal.components.aa.end-point.end-point-service', 'tip.portal.components.aa.event-emitter.eventEmitter',
                'tip.portal.components.aa.api.module-service', 'tip.portal.components.aa.api.user-service', 'tip.portal.components.aa.handler.errorService',
                'tipNotification', 'tip.portal.components.aa.restrictions-manage.api', 'portalConfig',
                'tip.portal.components.aa.user-manage.rm-roles-ndu', 'tip.portal.components.aa.current-session.current-session-service',
                'tip.portal.components.aa.api.group-service',
                'tip.portal.components.aa.service.dirty-checking',
                function ($stateParams, $state, $q, $templateRequest, tipDialogFactory, commonConfig, apiService, eventEmitter,
                    moduleService, userService, errorService, tipNotification, restrictionsManager, portalConfig, RMRoles, currentSession, apiGroups, dirtyChecking) {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-manage/non-deloitte-user/non-deloitte-user-details.html',
                scope: {
                    nonDeloitteUserGuid: '=?',
                    configuration: '=?'
                },
                controller: 'tip.portal.components.aa.user-manage.non-deloitte-user-ctrl'
            };
        }]);

})();
