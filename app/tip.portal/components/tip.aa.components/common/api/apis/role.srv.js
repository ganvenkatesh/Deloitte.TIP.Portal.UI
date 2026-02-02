(function () {
    'use strict';

    function RoleService(httpService) {
        return {
            getByName: function(name, moduleId){
                return httpService.get('roles?$select=id&$filter=name eq \'' + encodeURIComponent(name) + '\' and tipModuleId eq ' + moduleId);
            },
            getByModuleId: function(moduleId, orderBy){
                orderBy = orderBy || 'name';
                return httpService.get('roles?$filter=tipModuleId eq ' + moduleId + '&$orderby=' + orderBy);
            }
        };
    }

    RoleService.$inject = ['tip.portal.components.aa.api.httpService'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.role-service', RoleService);
})();
