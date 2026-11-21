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

    var data = {"OkPercent": 99.35791962262303, "KoPercent": 0.6420803773769677};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9930027096715782, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.9948435708435709, 500, 1500, "SPIKE 05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [0.9933274021352313, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [0.9964858979541276, 500, 1500, "SPIKE 03 GET /api/products/:id"], "isController": false}, {"data": [0.9931623931623932, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [0.9780649095725421, 500, 1500, "SPIKE 01 POST /api/login"], "isController": false}, {"data": [0.9973568281938326, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9974003466204506, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}, {"data": [0.9955292072186309, 500, 1500, "SPIKE 04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9928571428571429, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [0.9942787395461156, 500, 1500, "SPIKE 07 POST /api/checkout"], "isController": false}, {"data": [0.9982078853046595, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [0.9960664335664335, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [0.9978438743918621, 500, 1500, "SPIKE 02 GET /api/products?search="], "isController": false}, {"data": [0.9942610248732697, 500, 1500, "SPIKE 06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 1082419, 6950, 0.6420803773769677, 37.721582862089214, 0, 1842, 20.0, 63.0, 82.0, 164.9900000000016, 3298.5695478869293, 9117.947336620024, 807.0534413016383], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["SPIKE 05 GET /api/products/:id (2)", 152625, 709, 0.4645372645372645, 40.97967567567586, 0, 1834, 27.0, 60.0, 75.0, 114.0, 1178.7079584507858, 621.8118215309688, 191.05810850436342], "isController": false}, {"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 1.4, 1, 3, 1.0, 3.0, 3.0, 3.0, 6.234413965087282, 1.911724594763092, 1.44292588840399], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 0.8, 0, 1, 1.0, 1.0, 1.0, 1.0, 6.25, 2.08740234375, 1.446533203125], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 1124, 5, 0.44483985765124556, 19.746441281138807, 0, 1706, 1.0, 54.0, 75.75, 146.75, 3.5046583269933524, 1.8469447316706993, 0.5681349260326893], "isController": false}, {"data": ["SPIKE 03 GET /api/products/:id", 153382, 464, 0.30251268075784643, 41.14971769829529, 0, 1836, 27.0, 60.0, 75.0, 113.0, 1182.080212090385, 619.6915313044291, 191.93294469523568], "isController": false}, {"data": ["01 POST /api/login", 1170, 7, 0.5982905982905983, 17.994017094017092, 0, 1766, 2.0, 53.0, 80.45000000000005, 144.57999999999993, 3.569957435122889, 2.2827906406853096, 0.8143756817627046], "isController": false}, {"data": ["SPIKE 01 POST /api/login", 157419, 3294, 2.0925047167114514, 42.515878007102685, 0, 1842, 26.0, 61.900000000001455, 76.0, 216.9900000000016, 1209.2131845171796, 804.1809339425079, 271.69817409675227], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 1135, 3, 0.2643171806167401, 17.715418502202645, 0, 355, 1.0, 61.0, 84.20000000000005, 151.5600000000004, 3.5109861385648573, 30.58011711246137, 0.6043479435597378], "isController": false}, {"data": ["02 GET /api/products?search=", 1154, 2, 0.1733102253032929, 18.273830155979184, 0, 1099, 1.0, 52.5, 80.25, 145.45000000000005, 3.537826229578557, 30.182603945680263, 0.6098811530661671], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 1.0, 1, 1, 1.0, 1.0, 1.0, 1.0, 6.25, 1.91650390625, 1.446533203125], "isController": false}, {"data": ["SPIKE 04 GET /api/products?search= (2)", 152993, 615, 0.40197917551783413, 40.501656938552735, 0, 1833, 26.0, 59.0, 75.95000000000073, 112.0, 1180.0917891164333, 10065.877492383046, 202.84178971904043], "isController": false}, {"data": ["06 POST /api/cart", 1120, 7, 0.625, 8.519642857142854, 0, 1768, 1.0, 21.0, 36.0, 61.57999999999993, 3.4944416537445124, 1.0471807636447026, 1.4282244463104], "isController": false}, {"data": ["SPIKE 07 POST /api/checkout", 151977, 789, 0.5191575040960146, 42.449344308678484, 0, 1818, 27.0, 60.0, 75.0, 106.0, 1177.9062647744975, 376.02392112259054, 486.17016957490137], "isController": false}, {"data": ["07 POST /api/checkout", 1116, 2, 0.17921146953405018, 20.131720430107514, 0, 442, 3.0, 58.30000000000007, 97.14999999999986, 178.82999999999993, 3.512792103142627, 1.096914508091068, 1.4537961899898015], "isController": false}, {"data": ["03 GET /api/products/:id", 1144, 3, 0.26223776223776224, 18.88898601398603, 0, 1804, 1.0, 55.0, 79.0, 155.0999999999999, 3.5242616456207045, 1.8447096460104062, 0.5724891464909875], "isController": false}, {"data": ["SPIKE 02 GET /api/products?search=", 153748, 260, 0.16910789083435232, 41.038407003668624, 0, 1840, 26.0, 59.0, 74.95000000000073, 113.0, 1182.995421844343, 10042.959019315296, 203.93395427374676], "isController": false}, {"data": ["SPIKE 06 POST /api/cart", 152292, 790, 0.518740314658682, 16.2592716623328, 0, 1826, 9.0, 22.0, 29.0, 94.9900000000016, 1178.8218902391825, 350.8103223691849, 482.5184125004838], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 0.2, 0, 1, 0.0, 1.0, 1.0, 1.0, 6.257822277847309, 2.0900148623279096, 1.4361213235294117], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 6680, 96.11510791366906, 0.617136247608366], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 109, 1.5683453237410072, 0.010070037573250284], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 2, 0.02877697841726619, 1.847713316192713E-4], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 159, 2.287769784172662, 0.014689320863732067], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 1082419, 6950, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 6680, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 159, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 109, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 2, "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["SPIKE 05 GET /api/products/:id (2)", 152625, 709, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 696, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 10, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 3, "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 1124, 5, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 4, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1, "", "", "", "", "", ""], "isController": false}, {"data": ["SPIKE 03 GET /api/products/:id", 153382, 464, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 453, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 7, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 4, "", "", "", ""], "isController": false}, {"data": ["01 POST /api/login", 1170, 7, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 7, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["SPIKE 01 POST /api/login", 157419, 3294, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 3117, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 96, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 80, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 1135, 3, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 2, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1, "", "", "", "", "", ""], "isController": false}, {"data": ["02 GET /api/products?search=", 1154, 2, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1, "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 04 GET /api/products?search= (2)", 152993, 615, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 604, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 10, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 1, "", "", "", ""], "isController": false}, {"data": ["06 POST /api/cart", 1120, 7, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 7, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["SPIKE 07 POST /api/checkout", 151977, 789, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 767, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 13, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 8, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": ["07 POST /api/checkout", 1116, 2, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 2, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["03 GET /api/products/:id", 1144, 3, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["SPIKE 02 GET /api/products?search=", 153748, 260, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 253, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 4, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 3, "", "", "", ""], "isController": false}, {"data": ["SPIKE 06 POST /api/cart", 152292, 790, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 764, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 16, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 10, "", "", "", ""], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
