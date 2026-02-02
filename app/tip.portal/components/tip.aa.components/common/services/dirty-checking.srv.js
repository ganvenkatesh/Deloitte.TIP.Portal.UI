(function(){
	'use strict';

	angular.module('tip.portal.components.aa.service')
    	.factory('tip.portal.components.aa.service.dirty-checking', dirtyChecking);

    function dirtyChecking($rootScope, $state, tipDialogFactory, eventEmitter) {
        var unbind;

        return {
            binded: false,
            bind: function(scope, hasChanges){
                this.binded = true;
                var self = this;

                eventEmitter.on(scope, 'stateChangeStart:dirty-checking', function(data) {
                    if(hasChanges()){                        
                        tipDialogFactory.confirmation({
                            title: 'Confirmation',
                            messages: ['You have unsaved changes.', 'Please confirm you want to stop editing and lose your changes.'],
                            actions: [{
                                label: 'Cancel',
                                class: 'btn btn-secondary',
                                action: function (dialogInstance) {
                                    dialogInstance.dismiss('cancel');
                                }
                            }, {
                                label: 'Ok',
                                class: 'btn btn-primary',
                                action: function (dialogInstance) {
                                    dialogInstance.dismiss('cancel');
                                    self.unbind();
                                    data.callback();
                                }
                            }]
                        });
                    }else {
                        self.unbind();
                        data.callback();                        
                    }
                });

                unbind = $rootScope.$on('$stateChangeStart', function(event, toState, toParams){
                    if(hasChanges()){
                        event.preventDefault();
                        
                        tipDialogFactory.confirmation({
                            title: 'Confirmation',
                            messages: ['You have unsaved changes.', 'Please confirm you want to stop editing and lose your changes.'],
                            actions: [{
                                label: 'Cancel',
                                class: 'btn btn-secondary',
                                action: function (dialogInstance) {
                                    dialogInstance.dismiss('cancel');
                                }
                            }, {
                                label: 'Ok',
                                class: 'btn btn-primary',
                                action: function (dialogInstance) {
                                    dialogInstance.dismiss('cancel');
                                    self.unbind();
                                    $state.go(toState.name, toParams);
                                }
                            }]
                        });
                    }
                });

                scope.$on('$destroy', function() {
                    self.unbind();
                });
            },
            unbind: function(){
                unbind && unbind();
                this.binded = false;
            }
        }
    }

    dirtyChecking.$inject = ['$rootScope', '$state', 'tipDialogFactory', 'tip.portal.components.aa.event-emitter.eventEmitter'];
})();
