(function(){
    'use strict';

    function _arr(args){
        return Array.prototype.slice.call(args);
    }

    function RM($injector){
        var $uibModal = $injector.get('$uibModal');
        var $templateRequest = $injector.get('$templateRequest');

        var tpl = '';
        $templateRequest('tip.portal/components/tip.aa.components/restrictions-manage/restrictions-manage/restrictions-manage.html').then(function (template) {
            tpl = template;
        });

        var default_modal = {
            animation: true,
            size: 'lg',
            backdrop: 'static',
            controller: 'tip.portal.components.aa.restrictions-manage.ctrl'
        };

        return function(entityManager){
            return {
                add: function(){
                    return $uibModal.open( _.extend({template: tpl}, default_modal, entityManager.add.apply(null, _arr(arguments))));
                },
                edit: function(){
                    return $uibModal.open( _.extend({template: tpl}, default_modal, entityManager.edit.apply(null, _arr(arguments))));
                }
            };
        };
    }

    RM.$inject = ['$injector'];

    angular
        .module('tip.portal.components.aa.restrictions-manage')
        .factory('tip.portal.components.aa.restrictions-manage.api', RM);

})();
