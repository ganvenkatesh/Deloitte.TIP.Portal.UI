(function () {
    'use strict';

    function ServiceUserService(httpService) {
        return {
            getAll: function(){
                return httpService.get('serviceUsers?$orderby=userName');
            },
            getById: function(id){
                return httpService.get('serviceUsers(' + id + ')?$orderby=userName');
            },
            createServiceUser: function(user){
                return httpService.post('serviceUsers', user);
            }
        };
    }

    ServiceUserService.$inject = ['tip.portal.components.aa.api.httpService'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.serviceUserService', ServiceUserService);
})();
