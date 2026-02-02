(function () {
    'use strict';

    function ModuleService(httpService, apiService) {
        return {
            getAll: function(){
                return httpService.get('modules?$orderby=name');
            },
            getClientsByModules: function(ids){
                var url = 'modules?$expand=tipModuleClients($expand=module)&$select=tipModuleClients&$filter=';
                ids.forEach(function(id, index){
                    url += 'id+eq+' + id;
                    if(ids[index + 1]){
                        url += '+or+';
                    }
                });

                return httpService.get(url);
            },
            getModuleSecurableTypes: function(modulesId){
                return httpService.get(apiService.modules.get + '(' + modulesId + ')/securableTypes?$expand=attributes');
            }
        };
    }

    ModuleService.$inject = ['tip.portal.components.aa.api.httpService', 'tip.portal.components.aa.end-point.end-point-service'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.module-service', ModuleService);
})();
