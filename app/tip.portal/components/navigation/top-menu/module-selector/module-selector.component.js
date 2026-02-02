'use strict';

function ModuleSelectorController($scope, $window, eventEmitter, dirtyChecking) {
    var ctrl = this;

    //Helper function for resizing module selector dropdown
    var resizeModuleSelectorDropDown = function () {
        var screenHeight = $window.innerHeight;
        var moduleSelectorDropDown =  angular.element('.module-selector-scrollbar');
        moduleSelectorDropDown.css("max-height", screenHeight - 158 + 'px');

    };

    ctrl.$onInit = function () {
        if (angular.isUndefined(ctrl.currentModule)) {
            ctrl.currentModule = {
                title: 'Unauthorized module'
            };
        }
        ctrl.modules.forEach(function (_module_, _guid_, _modules_) {
            if (angular.isUndefined(_module_.title) && angular.isUndefined(_module_.name)) {
                console.log('Module could not be shown because of wrong Redis configuration');
            }
        });
        resizeModuleSelectorDropDown();
        angular.element($window).bind('resize', function () {

            resizeModuleSelectorDropDown();
            // manual $digest required as resize event
            // is outside of angular
            $scope.$digest();
        });
    };

    ctrl.selectModule = function (module) {
        if (dirtyChecking.binded) {
            eventEmitter.emit('stateChangeStart:dirty-checking', {
                callback: function () {
                    $window.open(module.sref, '_self');
                }
            });
        } else {
            $window.open(module.sref, '_self');
        }
    };

}

ModuleSelectorController.$inject = ['$scope', '$window', 'tip.portal.components.aa.event-emitter.eventEmitter', 'tip.portal.components.aa.service.dirty-checking'];

angular.module('tip.portal.components.navigation.top-menu')
    .component('moduleSelector', {
        bindings: {
            modules: '<',
            currentModule: '<'
        },
        template: '<div class="secondary-left">\n    ' +
        '<div class="selected-item dropdown">\n        ' +
        '<div class="dropdown-toggle row"  data-toggle="dropdown">\n            ' +
        '<span class="dropdown-toggle-title col-xs-10">{{$ctrl.currentModule.title}}</span>\n            ' +
        '<div class="dropdown-toggle-caret col-xs-2">\n                ' +
        '<span class="caret"></span>\n            ' +
        '</div>\n        ' +
        '</div>\n        ' +
        '<div class="dropdown-menu modules" role="menu" aria-labelledby="dropdownMenu1">\n            ' +
        '<div class="module-col">\n                ' +
        '<ul class="module-selector-scrollbar">\n                    ' +
        //    TODO remove ngIF after correcting configuration
        '<li ng-repeat="module in $ctrl.modules" ng-click="$ctrl.selectModule(module)" ng-if="!(module && (module.name === \'Portal\' || module.name === \'CC\'))">\n                        ' +
        '<a>{{module.title}}</a>\n                    ' +
        '</li>\n                ' +
        '</ul>\n            ' +
        '</div>\n        ' +
        '</div>\n    ' +
        '</div>\n' +
        '</div>',
        controller: ModuleSelectorController
    });
