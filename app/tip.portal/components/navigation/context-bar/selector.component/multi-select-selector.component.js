'use strict';

angular.module('tip.portal.components.navigation.context-bar').directive('tipMultiSelectSelector', function ($compile, $timeout) {

    return {
        restrict: 'E',
        scope: {
            options: "<"
        },
        controller: MultiSelectSelectorController,
        templateUrl: 'tip.portal/components/navigation/context-bar/selector.component/templates/multi-select-selector.component.html'
        // link: function (scope, element) {
        //     var template = '<span class="form-group context-bar-selector-pair">\n    ' +
        //         '<label for="{{selectorOptions.id}}">{{selectorOptions.label}}</label>\n    ' +
        //         '<select kendo-multi-select="{{selectorOptions.id}}" id="{{selectorOptions.id}}" k-options="selectorOptions"></select>\n' +
        //         '</span>';
        //     $timeout(function () {
        //         element.append(template);
        //         $compile(element.contents())(scope);
        //     }, true);
        // }
    };
});


function MultiSelectSelectorController($scope, tipMessageBus, tipPortalContextBar, $timeout, tipContext, portalNavigation, tipUtility, $rootScope, tipPortalContextBarPresets) {

    var currentModule = portalNavigation.getCurrentModule();

    // Set the defaults for the context selector
    var selectorDefaults = {
        open: open,
        highlightFirst: false,
        tagTemplate: '<span>#:values.length# item(s)</span>'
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
        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
        /*var parentParams = tipPortalContextBar.convertParamsIntoArray(event.targetScope[$scope.selectorOptions.id].options.parent);
        if (parentParams && parentParams[0]) {
            event.targetScope[$scope.selectorOptions.id].enable(false);
        }*/
        event.targetScope[$scope.selectorOptions.id].dataSource.autoBind = false;

        if (angular.isUndefined(event.targetScope[$scope.selectorOptions.id].options.dataSource.transport.parameterMap) && event.targetScope[$scope.selectorOptions.id].options.dataSource.type === 'odata-v4') {
            event.targetScope[$scope.selectorOptions.id].dataSource.transport.parameterMap = tipUtility.ODataV4GUIDFormatFix;
        }
        tipPortalContextBar.addSelectorReference(event.targetScope[$scope.selectorOptions.id], _guid_);
        /* For preventing backspace in multi selection to delete tags */
        var input = event.targetScope[$scope.selectorOptions.id].input;
        input.on('keydown', function (e) {
            if (e.which === 8 && !e.target.value.length) {
                e.stopImmediatePropagation();
                e.preventDefault();
            }
        });
        $._data(input[0]).events.keydown.reverse();
        /*================================================================*/
        /*event.targetScope[$scope.selectorOptions.id].dataSource.bind("requestStart", function (e) {
            if (this.options.event && this.options.event.name === 'multi-select-preset') {
                e.preventDefault();
                event.targetScope[$scope.selectorOptions.id].value(this.options.event.data)
                this.options.event = undefined;
            }
        });*/
    });

    var select = angular.isDefined($scope.selectorOptions.select) ? $scope.selectorOptions.select : function (e) {
    };
    $scope.selectorOptions.select = function (e) {
        select(e);
    };

    var change = angular.isDefined($scope.selectorOptions.change) ? $scope.selectorOptions.change : function (e) {
    };
    $scope.selectorOptions.change = function (e) {
        change(e);
        //e.sender.options.dataBounded = false;
        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
        tipMessageBus.publish({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.selector.' + $scope.selectorOptions.id + '.select',
            data: e.sender.value()
        });
        tipContext.set(currentModule.title, $scope.selectorOptions.id, {
            text: e.sender.dataItems().map(function (item) {
                return item[e.sender.options.dataTextField];
            }), value: e.sender.dataItems().map(function (item) {
                return item[e.sender.options.dataValueField];
            })
        });
    };

    var dataBound = angular.isDefined($scope.selectorOptions.dataBound) ? $scope.selectorOptions.dataBound : function (e) {
    };
    $scope.selectorOptions.dataBound = function (e) {
        dataBound(e);
        //e.sender.options.dataBounded = true;
    };

    var filtering = angular.isDefined($scope.selectorOptions.filtering) ? $scope.selectorOptions.filtering : function (e) {
    };
    $scope.selectorOptions.filtering = function (e) {
        filtering(e);
        //e.sender.options.dataBounded = false;
        if (e.sender.input[0].maxLength !== 15) {
            e.sender.input[0].maxLength = 15;
        }

        var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
        if (e.filter === undefined && tipPortalContextBar.getFilterValue(this.options.id, _guid_) !== undefined) {
            e.preventDefault();
            this.dataSource.filter({
                field: this.options.dataTextField,
                operator: this.options.filter || "startswith",
                value: tipPortalContextBar.getFilterValue(this.options.id, _guid_)
            });
        } else if (e.filter !== undefined && e.filter.value === '') {

            tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'context-bar.selector.' + $scope.selectorOptions.id + '.empty-filter'
            });

            //tipPortalContextBar.setFilterValue(this.options.id, _guid_, e.filter.value);
            tipContext.set(currentModule.title, this.options.id, {});
            var dependentSelectors = tipPortalContextBar.getDependentSelectors(this.options.id, _guid_);

            angular.forEach(dependentSelectors, function (selector) {
                selector.value("");
                selector.enable(false);
                selector.dataSource.filter({});
                tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'context-bar.selector.' + selector.options.id + '.empty-filter'
                });
            });
        } else {
            //e.preventDefault();
        }
    };
    var close = angular.isDefined($scope.selectorOptions.close) ? $scope.selectorOptions.close : function (e) {
    };
    $scope.selectorOptions.close = function (e) {
        close(e);
    };

    function open(e) {
        this.trigger("change");
        adjustDropDownWidth(e);
        e.sender.value(e.sender.value());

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

ContextBarController.$inject = ['$scope', 'tipMessageBus', 'tipPortalContextBar', '$timeout', 'tipContext', 'portalNavigation', 'tipUtility', '$rootScope', 'tipPortalContextBarPresets'];
