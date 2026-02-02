'use strict';

/**
 * @class tipContextBar
 * @description Service provider for supplying context bar with selectors configuration
 * @member tipui.core
 * @namespace tipui.core.context-bar
 */

angular.module('tip.portal.components.navigation.context-bar')
    .provider('tipPortalContextBar', function () {

        /* Context bar object with selectors collection and default state */

        var contextBar = {
            PRESET_MAX_COUNT: 15,
            SELECTOR_MAX_COUNT: 8,
            PRESET_NAME_MIN_LEGTH: 3,
            PRESET_NAME_MAX_LEGTH: 250,
            LABEL_MAX_LENGTH: 20,
            selectors: [],
            stateMap: [],
            state: 'disabled',
            filter: ''
        };

        /**
         * @description Define if the label length suits
         * @returns {boolean}
         */
        function isOkLabelLength(label) {
            return (label.length <= contextBar.LABEL_MAX_LENGTH);
        }

        function convertParamsIntoArray(params) {
            if (params) {
                if (!angular.isArray(params)) {
                    for (var prop in params) {
                        if (params.hasOwnProperty(prop)) {
                            return [params];
                        }
                    }
                    return [];
                } else {
                    return params;
                }
            } else {
                return [];
            }
        }

        /**
         * @description Get part of label to show
         * @returns {string}
         */
        function getOkLabelLength(label) {
            return label.substring(0, contextBar.LABEL_MAX_LENGTH - 1);
        }

        /**
         * @description Define single selector object in config state
         * @param {object} selector - Selector object
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {String} _state_ - for which selector is defined
         */
        this.addSelector = function (selector, _guid_, _state_) {
            if (contextBar.selectors[_guid_].configs.length < contextBar.SELECTOR_MAX_COUNT) {
                if (!isOkLabelLength(selector.label)) {
                    selector.label = getOkLabelLength(selector.label);
                }
                if (angular.isDefined(_state_)) {
                    contextBar.stateMap[_state_] = _guid_;
                }
                if (selector.type === 'multi-select') {
                    delete selector.minLength; // It causes multi select not to open
                    delete selector.parent; // It is not supported in multi-selection
                    selector.tagMode = 'single';
                    selector.autoClose = false;
                    selector.itemTemplate = '<tip-checkbox></tip-checkbox>#:data.' + selector.dataTextField + '#';
                    var dataBound = angular.isDefined(selector.dataBound) ? selector.dataBound : function () {
                    };
                    selector.dataBound = function (e) {
                        dataBound(e);
                        var items = e.sender.ul.find("li");
                        setTimeout(function () {
                            checkInputs(items);
                        });

                    };
                    var change = angular.isDefined(selector.change) ? selector.change : function () {
                    };
                    selector.change = function (e) {
                        var items = e.sender.ul.find("li");
                        checkInputs(items);
                        change(e);
                    };
                }
                contextBar.selectors[_guid_].configs.push(selector);
            }
        };

        /**
         * @description Define multiple selectors by passing selectors array in config state
         * @param {array} selectorList - List of selector objects
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {String} _state_ - for which selector is defined
         */

        this.addSelectors = function (selectorList, _guid_, _state_) {
            var selectors = selectorList.slice(0, contextBar.SELECTOR_MAX_COUNT);
            contextBar.selectors[_guid_] = {configs: [], references: []};
            angular.forEach(selectors, function (selector) {
                if (!isOkLabelLength(selector.label)) {
                    selector.label = getOkLabelLength(selector.label);
                }
                if (selector.type === 'multi-select') {
                    selector.tagMode = 'single';
                    delete selector.minLength; // It causes multi select not to open
                    delete selector.parent; // It is not supported in multi-selection
                    selector.autoClose = false;
                    selector.itemTemplate = '<tip-checkbox></tip-checkbox>#:data.' + selector.dataTextField + '#';
                    var dataBound = angular.isDefined(selector.dataBound) ? selector.dataBound : function () {
                    };
                    selector.dataBound = function (e) {
                        dataBound(e);
                        var items = e.sender.ul.find("li");
                        setTimeout(function () {
                            checkInputs(items);
                        });

                    };
                    var change = angular.isDefined(selector.change) ? selector.change : function () {
                    };
                    selector.change = function (e) {
                        var items = e.sender.ul.find("li");
                        checkInputs(items);
                        change(e);
                    };
                }
            });
            if (angular.isDefined(_state_)) {
                contextBar.stateMap[_state_] = _guid_;
            }
            contextBar.selectors[_guid_].configs = selectors;

        };

        /**
         * @description get max presets count
         * return {Number} - max presets count
         */

        this.getPresetCount = function () {
            return contextBar.PRESET_COUNT;
        };

        /**
         * @description set max presets count
         * @param {Number} count - max presets count
         */

        this.setPresetCount = function (count) {
            contextBar.PRESET_COUNT = count;
            return contextBar.PRESET_COUNT;
        };

        /**
         * @description get preset name min length
         * return {Number} length - preset name min length
         */

        this.getPresetNameMinLength = function () {
            return contextBar.PRESET_NAME_MIN_LEGTH;
        };

        /**
         * @description set preset name min length
         * @param {Number} length - preset name min length
         */

        this.setPresetNameMinLength = function (length) {
            contextBar.PRESET_NAME_MIN_LEGTH = length;
            return contextBar.PRESET_NAME_MIN_LEGTH;
        };
        /**
         * @description get preset name max length
         * return {Number} length - preset name max length
         */

        this.getPresetNameMaxLength = function () {
            return contextBar.PRESET_NAME_MAX_LEGTH;
        };

        /**
         * @description set preset name max length
         * @param {Number} length - preset name max length
         */

        this.setPresetNameMaxLength = function (length) {
            contextBar.PRESET_NAME_MAX_LEGTH = length;
            return contextBar.PRESET_NAME_MAX_LEGTH;
        };

        function checkInputs (index, elements) {
            elements.each(function (index, element) {
                var elem = $(element);
                var input = elem.find('tip-checkbox').children('input');
                input.prop('checked', elem.hasClass('k-state-selected'));
            });
        }

        /**
         * @class tipContextBar
         * @description Service for retrieving or defining new context bar selectors at application runtime
         * @member tipui.core
         * @namespace tipui.core.context-bar
         */

        this.$get = [
            'tipMessageBus',
            'tipContext',
            'portalNavigation',
            '$timeout',
            '$interval',
            function (
                tipMessageBus,
                tipContext,
                portalNavigation,
                $timeout,
                $interval) {

                return {

                    /**
                     * @description Retrieve selectors configs array at application runtime
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     * @return {array} selectors - List of selector objects
                     */

                    getSelectorsConfigs: function (_guid_) {

                        return angular.isDefined(contextBar.selectors[_guid_]) ? contextBar.selectors[_guid_].configs : [];
                    },

                    /**
                     * @description Retrieve selectors configs array at application runtime
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     * @return {array} selectors - List of selector objects
                     */

                    getSelectorsReferences: function (_guid_) {

                        return angular.isDefined(contextBar.selectors[_guid_]) ? contextBar.selectors[_guid_].references : [];
                    },

                    /**
                     * @description Define single selector object at runtime
                     * @param {object} selector - Selector object
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     * @param {String} _state_ - for which selector is defined
                     */

                    addSelectorConfig: function (selector, _guid_, _state_) {
                        if (angular.isUndefined(contextBar.selectors[_guid_])) {
                            contextBar.selectors[_guid_] = [];
                        }
                        if (angular.isUndefined(contextBar.selectors[_guid_].configs)) {
                            contextBar.selectors[_guid_].configs = [];
                        }
                        if (contextBar.selectors[_guid_].configs.length < contextBar.SELECTOR_MAX_COUNT) {
                            if (!isOkLabelLength(selector.label)) {
                                selector.label = getOkLabelLength(selector.label);
                            }
                            if (selector.type === 'multi-select') {
                                selector.tagMode = 'single';
                                delete selector.minLength; // It causes multi select not to open
                                delete selector.parent; // It is not supported in multi-selection
                                selector.autoClose = false;
                                selector.itemTemplate = '<tip-checkbox></tip-checkbox>#:data.' + selector.dataTextField + '#';
                                var dataBound = angular.isDefined(selector.dataBound) ? selector.dataBound : function () {
                                };
                                selector.dataBound = function (e) {
                                    var items = this.ul.find("li");
                                    setTimeout(function () {
                                        checkInputs(items);
                                    });
                                    dataBound(e);
                                };
                                var change = angular.isDefined(selector.change) ? selector.change : function () {
                                };
                                selector.change = function (e) {
                                    var items = this.ul.find("li");
                                    checkInputs(items);
                                    change(e);
                                };
                            }
                            contextBar.stateMap[_state_] = _guid_;
                            contextBar.selectors[_guid_].configs.push(selector);
                        }

                    },
                    /**
                     * @description replace current used selectors with new set of selectors configs at runtime
                     * @param [ray]selectors - Selectors config objects array
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     * @param {String} _state_ - for which selector is defined
                     */

                    addSelectorsConfigs: function (selectors, _guid_, _state_) {
                        if (selectors.length < contextBar.SELECTOR_MAX_COUNT && selectors.length > 0) {
                            if (angular.isUndefined(contextBar.selectors[_guid_])) {
                                contextBar.selectors[_guid_] = [];
                            }
                            angular.forEach(selectors, function (selector, index) {
                                if (!isOkLabelLength(selector.label)) {
                                    selector.label = getOkLabelLength(selector.label);
                                }
                            });

                            selectors.forEach(function (selector) {

                                /* overwriting multi-selector tag mode to achieve stable UX */
                                if (selector.type === 'multi-select') {
                                    selector.tagMode = 'single';
                                    delete selector.minLength; // It causes multi select not to open
                                    delete selector.parent; // It is not supported in multi-selection
                                    selector.autoClose = false;
                                    selector.itemTemplate = '<tip-checkbox></tip-checkbox>#:data.' + selector.dataTextField + '#';
                                    var dataBound = angular.isDefined(selector.dataBound) ? selector.dataBound : function () {
                                    };
                                    selector.dataBound = function (e) {
                                        dataBound(e);
                                        var items = e.sender.ul.find("li");
                                        setTimeout(function () {
                                            checkInputs(items);
                                        });

                                    };
                                    var change = angular.isDefined(selector.change) ? selector.change : function () {
                                    };
                                    selector.change = function (e) {
                                        var items = e.sender.ul.find("li");
                                        checkInputs(items);
                                        change(e);
                                    };
                                }
                                tipContext.set(portalNavigation.getCurrentModule().title, selector.id, {});
                            });
                            tipMessageBus.publish({
                                module: 'tipui',
                                channel: 'tipui',
                                topic: 'context-bar.selectors.changed',
                                data: {selectors: selectors}
                            });
                            contextBar.stateMap[_state_] = _guid_;
                            contextBar.selectors[_guid_].configs = selectors;
                            tipMessageBus.publish({
                                module: 'tipui',
                                channel: 'tipui',
                                topic: 'navigation.initialized',
                                data: {module: portalNavigation.getCurrentModule()}
                            });
                        }

                    },

                    /**
                     * @description Add selector reference after widget is created
                     * @param {object} selector - Selector object
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     */

                    addSelectorReference: function (selector, _guid_) {
                        if (angular.isUndefined(contextBar.selectors[_guid_])) {
                            contextBar.selectors[_guid_] = [];
                        }
                        if (angular.isUndefined(contextBar.selectors[_guid_].references)) {
                            contextBar.selectors[_guid_].references = [];
                        }
                        if (contextBar.selectors[_guid_].references.length < contextBar.SELECTOR_MAX_COUNT) {
                            contextBar.selectors[_guid_].references[selector.options.id] = selector;
                        }
                    },

                    getSelectorsGroupIdByState: function (_state_) {

                        return contextBar.stateMap[_state_] ? contextBar.stateMap[_state_] : null;
                    },

                    /**
                     * @description Function for disabling context bar
                     */

                    disable: function () {
                        contextBar.state = 'disabled';
                        tipMessageBus.publish({
                            module: 'tipui',
                            channel: 'tipui',
                            topic: 'context-bar.disable',
                            data: {state: 'disabled'}
                        });
                    },

                    /**
                     * @description Function for enabling context bar
                     */

                    enable: function () {
                        contextBar.state = 'enabled';
                        tipMessageBus.publish({
                            module: 'tipui',
                            channel: 'tipui',
                            topic: 'context-bar.enable',
                            data: {state: 'enabled'}
                        });
                    },

                    /**
                     * @description Retrieve context bar state
                     * @return {state} - State of the context bar
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     */

                    state: function () {
                        return contextBar.state;
                    },

                    getDependentSelectors: function (id, _guid_) {
                        /* if(angular.isUndefined(contextBar.selectors[_guid_])) contextBar.selectors[_guid_] = [];
                         if(angular.isUndefined(contextBar.selectors[_guid_].configs)) contextBar.selectors[_guid_].configs = [];*/

                        return contextBar.selectors[_guid_].configs.filter(function (selector) {
                            var paramsArray = convertParamsIntoArray(selector.parent);
                            for (var i in paramsArray) {
                                if (paramsArray[i].id === id) {
                                    return contextBar.selectors[_guid_].references[id] && selector.type === 'combo-box';
                                }
                            }
                        }).map(function (selector) {
                            return contextBar.selectors[_guid_].references[selector.id];
                        });
                    },

                    convertParamsIntoArray: function (params) {
                        return convertParamsIntoArray(params);
                    },

                    /**
                     * @description programmatically sets the value of the selector
                     * @param {object} selector - selector object
                     * @param {object} filterParams - selector's filter object
                     */

                    setSelector: function (selector, filterParams) {
                        var _guid_ = this.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : this.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
                        var selectorsReferences = this.getSelectorsReferences(_guid_);
                        var that = this;

                        $timeout(function () {

                            selectorsReferences[selector.id].dataSource.filter({});
                            selectorsReferences[selector.id].enable(true);
                            tipContext.set(portalNavigation.getCurrentModule().title, selector.id, selector);
                            /*selectorsReferences[selector.id].bind('dataBound', function (e) {
                             selectorsReferences[selector.id].options.dataBounded = true;
                             });*/
                            var interval = $interval(function () {
                                if (selectorsReferences[selector.id].options.dataBounded === true) {
                                    $interval.cancel(interval);
                                    selectorsReferences[selector.id].text(selector.text);
                                    selectorsReferences[selector.id].options.dataBounded = false;
                                    that.setFilterValue(selector.id, _guid_, selector.text);
                                }

                            });

                            if (filterParams) {
                                selectorsReferences[selector.id].dataSource.filter(filterParams);
                            } else if (selectorsReferences[selector.id].options.parent) {
                                var parent = tipContext.get(portalNavigation.getCurrentModule().title, selectorsReferences[selector.id].options.parent.id);
                                if (parent.value) {
                                    selectorsReferences[selector.id].dataSource.filter({
                                        field: selectorsReferences[selector.id].options.parent.field,
                                        operator: selectorsReferences[selector.id].options.parent.filter || "eq",
                                        value: parent.value
                                    });
                                }

                            } else if (!selectorsReferences[selector.id].options.parent) {
                                selectorsReferences[selector.id].dataSource.filter({
                                    field: selectorsReferences[selector.id].options.dataTextField,
                                    operator: selectorsReferences[selector.id].options.filter || "startswith",
                                    value: selector.text
                                });
                            }
                        }, 500);

                    },


                    /**
                     * @description get max presets count
                     * return {Number} - max presets count
                     */

                    getPresetMaxCount: function () {
                        return contextBar.PRESET_MAX_COUNT;
                    },

                    /**
                     * @description set max presets count
                     * @param {Number} count - max presets count
                     */

                    setPresetMaxCount: function (count) {
                        contextBar.PRESET_MAX_COUNT = count;
                        return contextBar.PRESET_MAX_COUNT;
                    },

                    /**
                     * @description get preset name min length
                     * return {Number} length - preset name min length
                     */

                    getPresetNameMinLength: function () {
                        return contextBar.PRESET_NAME_MIN_LEGTH;
                    },

                    /**
                     * @description set preset name min length
                     * @param {Number} length - preset name min length
                     */

                    setPresetNameMinLength: function (length) {
                        contextBar.PRESET_NAME_MIN_LEGTH = length;
                        return contextBar.PRESET_NAME_MIN_LEGTH;
                    },
                    /**
                     * @description get preset name max length
                     * return {Number} length - preset name max length
                     */

                    getPresetNameMaxLength: function () {
                        return contextBar.PRESET_NAME_MAX_LEGTH;
                    },

                    /**
                     * @description set preset name max length
                     * @param {Number} length - preset name max length
                     */

                    setPresetNameMaxLength: function (length) {
                        contextBar.PRESET_NAME_MAX_LEGTH = length;
                        return contextBar.PRESET_NAME_MAX_LEGTH;
                    },
                    /**
                     * @description get preset name max length
                     * return {Number} length - preset name max length
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     */

                    getFilterValue: function (id, _guid_) {
                        return contextBar.selectors[_guid_].references[id].options.filterValue ? contextBar.selectors[_guid_].references[id].options.filterValue : undefined;
                    },

                    /**
                     * @description set preset name max length
                     * @param {Number} length - preset name max length
                     * @param {String} _guid_ - GUID of unique defined selectors set
                     */

                    setFilterValue: function (id, _guid_, filter) {
                        contextBar.selectors[_guid_].references[id].options.filterValue = filter;
                        return contextBar.selectors[_guid_].references[id].options.filterValue;
                    }

                    /*getStateByRoute: function(state){
                     return contextBar.stateMap[state];
                     }*/
                };
            }];
    });
