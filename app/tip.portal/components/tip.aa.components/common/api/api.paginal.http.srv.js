(function () {
    'use strict';

    angular.module('tip.portal.components.aa.api')
        .factory('tip.portal.components.aa.api.paginalHttpService', PaginalHttpService);

    PaginalHttpService.$inject = ['tip.portal.components.aa.api.httpService', '$q', 'CONFIG'];

    function PaginalHttpService(httpService, $q, CONFIG) {
        function addGET2URL(url, args) {
            if (url.indexOf('?') > 0) {
                url += url.indexOf('&') !== url.length - 1 ? '&' : '';
            }
            url += _.map(_.keys(args), function (k) {
                return k + '=' + args[k];
            }).join('&');
            return url;
        }

        function _getAll(url, typeApi, options, results) {
            options = options || {};
            var defaults = {
                args: {
                    $top: CONFIG.ccTop || 50,
                    $skip: 0
                },
                merge_responses: true,
                parse_url: true,
                total: false,
                _totals: {
                    '@odata.count': 'value',
                    'Total': 'DataPage'
                }
            };

            if (!results) {
                defaults.args.$count = true;
            } else {
                delete options.args.$count;
            }

            _.defaults(options, defaults);

            var _url = url;

            if (options.parse_url) {
                var parse = url.match(/(\$\w+)=(\d+)/g);

                if (parse) {
                    parse.forEach(function (t) {
                        var name = t.split('=')[0];
                        var value = t.split('=')[1];
                        if (options.args.hasOwnProperty(name)) {
                            options.args[name] = value;
                            url = url.replace(t + '&', '');
                            url = url.replace('?' + t, '?');
                            url = url.replace('&' + t, '');
                        }
                    });
                }
                if (url !== _url) {
                    _url = url;
                }
                options.parse_url = false;
            }

            _url = addGET2URL(_url, options.args);

            return httpService.get(_url, typeApi).then((function (o) {
                return function (response) {
                    if (!o.total) {
                        _.forEach(o._totals, function (data_name, count_name) {
                            if (response.hasOwnProperty(count_name)) {
                                o.total = {
                                    data: data_name,
                                    count: count_name,
                                    value: response[count_name]
                                };
                                return false;
                            }
                        });
                    }

                    if (o.merge_responses) {
                        if (!results) {
                            results = {};
                            results[o.total.data] = [];
                            results[o.total.count] = o.total.value;
                        }
                        results[o.total.data] = results[o.total.data].concat(response[o.total.data]);
                    } else {
                        if (!results) {
                            results = [];
                        }
                        results.push(response);
                    }

                    if (o.total.value && _.isObject(o.args)) {
                        o.args.$skip += response[o.total.data].length;
                        if (o.args.$skip - 0 >= o.total.value) {
                            return results;
                        } else {
                            return _getAll(url, typeApi, o, results);
                        }
                    }
                    return results;
                };
            }(options)));
        }

        return {
            MAX_URL: 2070, // max url length for IE is 2083, but we should round it "a little"
            addGetArgs2URL: addGET2URL,
            getAll: function (url, typeApi, options, result) {
                if (_.isArray(url)) {
                    return this.getAllByListOfUrls(url, typeApi, options, result);
                } else {
                    return this.getAllByPagination(url, typeApi, options, result);
                }
            },
            getAllByPagination: function (url, typeApi, options, result) {
                var defer = $q.defer();

                if (url + '' === url) {
                    _getAll(url, typeApi, options, result).then(function (response) {
                        defer.resolve(response);
                    }).catch(function (e) {
                        defer.reject(e);
                    });
                } else {
                    this.getAllByListOfUrls(url).then(function (responses) {
                        var data_key, count_key;
                        if (responses[0].hasOwnProperty('Total')) {
                            data_key = 'DataPage';
                            count_key = 'Total';
                        } else {
                            data_key = 'value';
                            count_key = '@odata.count';
                        }

                        var tmp = [], result = {};
                        responses.forEach(function (item) {
                            tmp = tmp.concat(item[data_key]);
                        });
                        result[data_key] = tmp;
                        result[count_key] = responses[0][count_key];
                        defer.resolve(result);
                    }).catch(function (e) {
                        defer.reject(e);
                    });
                }

                return defer.promise;
            },

            getAllByListOfUrls: function (urls, typeApi) {
                if (_.isArray(urls)) {
                    var promisses = [];

                    urls.forEach(function (url) {
                        promisses.push(httpService.get(url, typeApi));
                    });
                    return $q.all(promisses);
                } else {
                    return httpService.get.apply(null, Array.prototype.slice.call(arguments, 0));
                }
            }
        };
    }
})();
