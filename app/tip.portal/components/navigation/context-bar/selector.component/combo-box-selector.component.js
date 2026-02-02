'use strict';

angular.module('tip.portal.components.navigation.context-bar').directive('tipComboBoxSelector', function ($compile, $timeout) {

    return {
        restrict: 'E',
        scope: {
            options: "<"
        },
        controller: ComboBoxSelectorController,
        link: function (scope, element) {
            var template = '<span class="form-group context-bar-selector-pair">\n    <label for="{{selectorOptions.id}}">{{selectorOptions.label}}</label>\n    <input kendo-combo-box="{{selectorOptions.id}}" id="{{selectorOptions.id}}"\n k-options="selectorOptions">\n</input>\n</span>';
            $timeout(function () {
                element.append(template);
                $compile(element.contents())(scope);
            }, true);
        }
    };
});


function ComboBoxSelectorController($scope, tipMessageBus, tipPortalContextBar, $timeout, tipContext, portalNavigation, tipUtility, $rootScope) {

    var currentModule = portalNavigation.getCurrentModule();
    var selectorsReferences = tipPortalContextBar.getSelectorsReferences(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
    var selectorsConfigs = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));

    // Set the defaults for the context selector
    var selectorDefaults = {
        open: open,
        highlightFirst: false
    };
    $rootScope.selectorClickedValues = [];

    // Validate config options
    if ($scope.options.cascadeFrom !== null) {
        console.log("Please use the parent object property vs. the Kendo cascadeFrom property for the Context Selector configuration.");
        $scope.options.cascadeFrom = null;
    }

    if ($scope.options.cascadeFromField !== null) {
        console.log("Please use the parent object property vs. the Kendo cascadeFromField property for the Context Selector configuration.");
        $scope.options.cascadeFromField = null;
    }

    // Extend the default options with the configured options for the selector
    $scope.selectorOptions = angular.extend({}, selectorDefaults, $scope.options);

    /* Add kendo drop down list instance into context bar service for later use */
    $scope.$on('kendoWidgetCreated', function (event) {
        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name),
            parentParams = tipPortalContextBar.convertParamsIntoArray(event.targetScope[$scope.selectorOptions.id].options.parent);
        if (parentParams && parentParams[0]) {
            event.targetScope[$scope.selectorOptions.id].enable(false);
        }
        event.targetScope[$scope.selectorOptions.id].dataSource.autoBind = false;

        if (angular.isUndefined(event.targetScope[$scope.selectorOptions.id].options.dataSource.transport.parameterMap) && event.targetScope[$scope.selectorOptions.id].options.dataSource.type === 'odata-v4') {
            event.targetScope[$scope.selectorOptions.id].dataSource.transport.parameterMap = tipUtility.ODataV4GUIDFormatFix;
        }
        tipPortalContextBar.addSelectorReference(event.targetScope[$scope.selectorOptions.id], _guid_);
    });

    $scope.selectorOptions.select = function (e) {
        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
        var that = this,
            selectorsNestLevel = 0;

        /** This function uses the closure ability to check all children selectors which are related with parent selector **/
        function resetDependentSelector(dependentSelectors) {
            angular.forEach(dependentSelectors, function (selector) {
                var childSelector = tipPortalContextBar.getDependentSelectors(selector.options.id, _guid_),
                    parentSelectors = tipPortalContextBar.convertParamsIntoArray(selector.options.parent),
                    numberOfParentSelectors = parentSelectors.length;
                selectorsNestLevel++;
                selector.value("");
                selector.trigger("change");
                //selector.text('');
                if (numberOfParentSelectors === 1) {
                    if (selectorsNestLevel === 1) {
                        selector.enable(true);
                        selector.dataSource.filter({
                            field: selector.options.parent.field,
                            operator: selector.options.parent.filter || 'eq',
                            value: e.sender.dataItem(e.item)[e.sender.options.dataValueField]
                        });
                        resetDependentSelector(childSelector);
                    } else {
                        selector.enable(false);
                    }
                } else {
                    var numOfClickedParents = 0;
                    for (var i in parentSelectors) {
                        if ($rootScope.selectorClickedValues.indexOf(parentSelectors[i].id) > -1) {
                            numOfClickedParents++;
                        }
                    }
                    if (numOfClickedParents === numberOfParentSelectors) {
                        selector.enable(true);
                    } else {
                        selector.enable(false);
                    }
                    resetDependentSelector(childSelector);
                }

            });
        }

        if (e.item && e.item.text() !== '') {
            if ($rootScope.selectorClickedValues.indexOf(that.options.id) === -1) {
                $rootScope.selectorClickedValues.push(that.options.id);
            }
            tipContext.set(currentModule.title, $scope.selectorOptions.id, {
                text: e.sender.dataItem(e.item)[e.sender.options.dataTextField],
                value: e.sender.dataItem(e.item)[e.sender.options.dataValueField]
            });
            tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'context-bar.selector.' + $scope.selectorOptions.id + '.select',
                data: {
                    text: e.sender.dataItem(e.item)[e.sender.options.dataTextField],
                    value: e.sender.dataItem(e.item)[e.sender.options.dataValueField]
                }
            });
            resetDependentSelector(tipPortalContextBar.getDependentSelectors(that.options.id, _guid_));
        }
    };

    /*$scope.selectorOptions.dataBound = function (e) {
     if (e.sender.options.parent !== undefined) {
     if (e.sender.selectedIndex === -1) {
     /!*if (e.sender.dataSource.view().length > 0) {
     e.sender.select(0);
     } else {*!/
     e.sender.value("");
     //}
     }
     }
     };*/

    $scope.selectorOptions.dataBound = function (e) {
        //adjustDropDownWidth(e);
        e.sender.options.dataBounded = true;
    };

    $scope.selectorOptions.filtering = function (e) {
        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
        if (e.filter === undefined && tipPortalContextBar.getFilterValue(this.options.id, _guid_) !== undefined) {
            e.preventDefault();
            this.dataSource.filter({
                field: this.options.dataTextField,
                operator: this.options.filter || "startswith",
                value: tipPortalContextBar.getFilterValue(this.options.id, _guid_)
            });
        } else if (e.filter !== undefined && e.filter.value !== '') {

            tipPortalContextBar.setFilterValue(this.options.id, _guid_, e.filter.value);
            //tipContext.set(currentModule.title, this.options.id, {})
        } else if (e.filter !== undefined && e.filter.value === '') {

            tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'context-bar.selector.' + $scope.selectorOptions.id + '.empty-filter'
            });

            tipPortalContextBar.setFilterValue(this.options.id, _guid_, e.filter.value);
            tipContext.set(currentModule.title, this.options.id, {});
            var dependentSelectors = tipPortalContextBar.getDependentSelectors(this.options.id, _guid_);

            angular.forEach(dependentSelectors, function (selector) {
                selector.value("");
                selector.text("");
                selector.enable(false);
                selector.dataSource.filter({});
                tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'context-bar.selector.' + selector.options.id + '.empty-filter'
                });
            });
        }
    };

    function open(e) {

        adjustDropDownWidth(e);
        if (e.sender.text() === e.sender.value()) {
            e.sender.text(e.sender.value());
        }

        tipMessageBus.publish({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.selector.' + $scope.selectorOptions.id + '.opened'
        });
        //this.list.width("auto");
    }

    function adjustDropDownWidth(e) {
        var maxLength = 0;
        angular.forEach(e.sender.items(), function (item, index) {
            maxLength = e.sender.dataItem(index)[e.sender.options.dataTextField].length > maxLength ? e.sender.dataItem(index)[e.sender.options.dataTextField].length : maxLength;
            //console.log(e.sender.dataItem(index)[e.sender.options.dataTextField])
        });
        // maxLength = maxLength > 400 ? 400 : maxLength;

        var listContainer = e.sender.list.closest(".k-list-container");

        // Add context selector classes to the list container
        listContainer.addClass('context-selector-list-container');

        // Set the width of the list container to auto
        //listContainer.width("auto");
    }
}

ContextBarController.$inject = ['$scope', 'tipMessageBus', 'tipPortalContextBar', '$timeout', 'tipContext', 'portalNavigation', 'tipUtility', '$rootScope'];
