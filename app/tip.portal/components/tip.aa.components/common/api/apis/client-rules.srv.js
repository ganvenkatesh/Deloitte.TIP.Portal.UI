(function () {
    'use strict';

    function ClientRulesService(httpService) {
        return {
            getByClientId: function(clientId){
                return httpService.get('clientRules(' + clientId + ')');
            },
            update: function(clientId, domains){
                return httpService.put('clientRules(' + clientId + ')', {id: clientId, domains: domains});
            },
            create: function(clientId, domains){
                return httpService.post('clientRules', {id: clientId, domains: domains});
            },
            delete: function(clientId){
                return httpService.delete('clientRules(' + clientId + ')');
            }
        };
    }

    ClientRulesService.$inject = ['tip.portal.components.aa.api.httpService'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.clientRulesService', ClientRulesService);
})();
