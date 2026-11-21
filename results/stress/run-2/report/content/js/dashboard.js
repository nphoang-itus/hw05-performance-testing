/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 98.8208840005949, "KoPercent": 1.179115999405095};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9854327344150218, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [0.9949180541450638, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 02 GET /api/products?search="], "isController": false}, {"data": [0.9291307899019248, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9955680801634245, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 07 POST /api/checkout"], "isController": false}, {"data": [0.9970018365625948, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 03 GET /api/products/:id"], "isController": false}, {"data": [0.9955960870451909, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [0.9934801191728827, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 01 POST /api/login"], "isController": false}, {"data": [0.9963117324100573, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 4235970, 49947, 1.179115999405095, 44.90433147543639, 0, 5545, 65.0, 119.0, 131.0, 156.0, 5229.605505198778, 14423.744570829573, 1273.8401437410955], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 5.4, 0, 23, 1.0, 23.0, 23.0, 23.0, 6.031363088057901, 1.8494609469240049, 1.395930714716526], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 2.6, 0, 10, 1.0, 10.0, 10.0, 10.0, 5.91016548463357, 1.973902925531915, 1.3678800975177305], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 598688, 1694, 0.2829520551606179, 47.313044524026544, 0, 5340, 79.0, 114.0, 122.0, 140.0, 832.6073774914748, 436.54818117943836, 135.20463619112385], "isController": false}, {"data": ["CANARY 02 GET /api/products?search=", 136, 0, 0.0, 1.1397058823529416, 0, 7, 1.0, 2.0, 2.0, 5.519999999999982, 1.5671994376519665, 13.774945281260443, 0.2708591112193042], "isController": false}, {"data": ["01 POST /api/login", 641548, 41146, 6.413549726598789, 56.79704870095521, 0, 5545, 82.0, 115.0, 123.0, 139.9900000000016, 890.818658720483, 657.0879384593114, 191.32432309703296], "isController": false}, {"data": ["CANARY 04 GET /api/products?search= (2)", 127, 0, 0.0, 0.9291338582677164, 0, 4, 1.0, 2.0, 2.0, 3.719999999999999, 1.5245366368961875, 13.33628421579396, 0.2634833711466436], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 599176, 1362, 0.2273121753875322, 46.83849319732472, 0, 5307, 77.0, 114.0, 121.0, 138.0, 833.0693969598423, 7115.938391947513, 143.44420424313057], "isController": false}, {"data": ["CANARY 07 POST /api/checkout", 119, 0, 0.0, 2.0084033613445365, 0, 11, 1.0, 4.0, 4.0, 9.999999999999986, 1.5576120106284115, 0.4821904368839906, 0.6456261902969934], "isController": false}, {"data": ["02 GET /api/products?search=", 600034, 522, 0.08699507027935084, 47.18464453680993, 0, 4863, 80.0, 115.0, 122.0, 141.0, 833.6422265877901, 7081.854937333194, 143.8278906599502], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 4.0, 0, 13, 2.0, 13.0, 13.0, 13.0, 5.959475566150179, 1.8274173122765198, 1.3792926847437426], "isController": false}, {"data": ["CANARY 03 GET /api/products/:id", 132, 0, 0.0, 0.5681818181818183, 0, 2, 1.0, 1.0, 2.0, 2.0, 1.5565119981133189, 0.8064687002535227, 0.25348824140675663], "isController": false}, {"data": ["06 POST /api/cart", 598218, 2016, 0.337000892651174, 19.242884700895328, 0, 5286, 28.0, 43.0, 48.0, 60.0, 832.1308000150229, 244.58420016450503, 341.2302669168409], "isController": false}, {"data": ["07 POST /api/checkout", 597787, 2272, 0.3800684859322802, 49.13868986779576, 0, 5397, 82.0, 115.0, 122.0, 139.0, 831.8147536923193, 263.67310342494443, 343.8022624152235], "isController": false}, {"data": ["CANARY 01 POST /api/login", 137, 0, 0.0, 1.138686131386862, 0, 3, 1.0, 2.0, 3.0, 3.0, 1.5559871432303203, 0.9785700392971936, 0.357086893221802], "isController": false}, {"data": ["03 GET /api/products/:id", 599604, 935, 0.15593625125916438, 47.00742156489988, 0, 5304, 78.0, 114.0, 122.0, 143.0, 833.33541804779, 434.6820849541988, 135.50639625140545], "isController": false}, {"data": ["CANARY 05 GET /api/products/:id (2)", 123, 0, 0.0, 0.7317073170731704, 0, 3, 1.0, 1.0, 2.0, 2.760000000000005, 1.5274569704194918, 0.7942892668206543, 0.2487671877716514], "isController": false}, {"data": ["CANARY 06 POST /api/cart", 121, 0, 0.0, 0.6115702479338845, 0, 2, 1.0, 1.0, 2.0, 2.0, 1.5430327607534082, 0.4430191715444355, 0.6336441914699619], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 1.8, 0, 6, 1.0, 6.0, 6.0, 6.0, 5.875440658049354, 1.962305376028202, 1.3483677291421856], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 47878, 95.85760906560955, 1.130272405139791], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 975, 1.9520691933449457, 0.02301716017818823], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 46, 0.09209762348088975, 0.0010859378135350344], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1048, 2.0982241175646186, 0.024740496273580787], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 4235970, 49947, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 47878, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1048, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 975, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 46, "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 598688, 1694, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1646, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 27, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 20, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["01 POST /api/login", 641548, 41146, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 39358, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 899, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 852, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 37, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 599176, 1362, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1321, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 23, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 18, "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["02 GET /api/products?search=", 600034, 522, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 514, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 4, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 3, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["06 POST /api/cart", 598218, 2016, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1941, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 42, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 31, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 2, "", ""], "isController": false}, {"data": ["07 POST /api/checkout", 597787, 2272, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 2193, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 39, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 37, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 3, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["03 GET /api/products/:id", 599604, 935, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 905, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 16, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 12, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 2, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
