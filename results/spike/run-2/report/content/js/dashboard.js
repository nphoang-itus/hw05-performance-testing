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

    var data = {"OkPercent": 99.97991779450028, "KoPercent": 0.02008220549971806};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9996755276840656, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.9996808734771778, 500, 1500, "SPIKE 05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [1.0, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [0.9997316967865293, 500, 1500, "SPIKE 03 GET /api/products/:id"], "isController": false}, {"data": [1.0, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [0.9994812067928143, 500, 1500, "SPIKE 01 POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [1.0, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}, {"data": [0.9997156316069287, 500, 1500, "SPIKE 04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9995598591549296, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [0.9996731883742211, 500, 1500, "SPIKE 07 POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [0.9991334488734835, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [0.9997722404156305, 500, 1500, "SPIKE 02 GET /api/products?search="], "isController": false}, {"data": [0.999667716310471, 500, 1500, "SPIKE 06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 1140313, 229, 0.02008220549971806, 23.40340941478446, 0, 889, 13.0, 63.0, 76.0, 216.9900000000016, 3468.2951013133325, 9592.646691282142, 854.2229795075081], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["SPIKE 05 GET /api/products/:id (2)", 161378, 33, 0.020448883986664848, 25.548532017994685, 0, 886, 16.0, 51.0, 76.0, 139.9800000000032, 1247.221578174511, 648.0669587221772, 203.06550357688], "isController": false}, {"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 3.4, 1, 9, 2.0, 9.0, 9.0, 9.0, 6.234413965087282, 1.911724594763092, 1.44292588840399], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 1.0, 0, 2, 1.0, 2.0, 2.0, 2.0, 6.265664160401002, 2.0926339285714284, 1.45015859962406], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 1142, 0, 0.0, 13.009632224168131, 0, 354, 1.0, 39.0, 59.0, 134.27999999999975, 3.5645727662895044, 1.8527055696449473, 0.5804995366757706], "isController": false}, {"data": ["SPIKE 03 GET /api/products/:id", 162130, 23, 0.014186146919138963, 25.733787701227268, 0, 884, 16.0, 50.0, 73.0, 124.0, 1248.9504132868049, 648.2994032160685, 203.37700011266207], "isController": false}, {"data": ["01 POST /api/login", 1170, 0, 0.0, 11.176923076923092, 0, 279, 2.0, 35.0, 54.0, 110.31999999999971, 3.5623921006238755, 2.2409518190274365, 0.8175411559048933], "isController": false}, {"data": ["SPIKE 01 POST /api/login", 162878, 60, 0.036837387492479036, 25.99129409742246, 0, 884, 17.0, 52.0, 76.0, 151.9900000000016, 1250.6661138113996, 788.4215139284014, 286.91237232018767], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 1148, 0, 0.0, 12.57317073170734, 0, 437, 2.0, 35.0, 54.0, 142.0, 3.5599327706076074, 30.244729146251835, 0.6142558077605293], "isController": false}, {"data": ["02 GET /api/products?search=", 1164, 0, 0.0, 11.281786941580757, 0, 344, 2.0, 31.0, 49.0, 131.0, 3.57595996399463, 30.343379472254053, 0.6175852449025674], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 1.6, 0, 3, 2.0, 3.0, 3.0, 3.0, 6.242197253433208, 1.9141112671660423, 1.4447272940074904], "isController": false}, {"data": ["SPIKE 04 GET /api/products?search= (2)", 161762, 31, 0.01916395692437037, 25.335591795353572, 0, 887, 16.0, 51.0, 77.0, 130.9900000000016, 1247.4801613313693, 10673.997604394006, 215.24921574359342], "isController": false}, {"data": ["06 POST /api/cart", 1136, 0, 0.0, 6.104753521126759, 0, 595, 1.0, 13.0, 20.149999999999864, 65.62999999999988, 3.570777461353249, 1.025203685193218, 1.4687759321426552], "isController": false}, {"data": ["SPIKE 07 POST /api/checkout", 160643, 30, 0.018674950044508632, 26.22706871759097, 0, 889, 17.0, 57.0, 79.0, 171.0, 1244.22396232699, 384.80351935543837, 516.1224371616285], "isController": false}, {"data": ["07 POST /api/checkout", 1129, 0, 0.0, 11.701505757307345, 0, 333, 3.0, 32.0, 50.0, 116.70000000000005, 3.5727056679124196, 1.1030121810988365, 1.4807418971336077], "isController": false}, {"data": ["03 GET /api/products/:id", 1154, 0, 0.0, 12.081455805892517, 0, 704, 1.0, 32.0, 48.0, 140.25000000000023, 3.558620094177, 1.8500881897524692, 0.5795749054452438], "isController": false}, {"data": ["SPIKE 02 GET /api/products?search=", 162452, 18, 0.011080195996355846, 25.415962869031933, 0, 885, 16.0, 52.0, 75.0, 123.0, 1249.035075579339, 10617.039899120226, 215.65910633005797], "isController": false}, {"data": ["SPIKE 06 POST /api/cart", 161007, 34, 0.021117094287825995, 10.115007422037742, 0, 882, 6.0, 20.0, 28.0, 146.9900000000016, 1246.0491897162847, 358.2844142638375, 512.5836019244239], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 0.4, 0, 1, 0.0, 1.0, 1.0, 1.0, 6.273525721455458, 2.095259567126725, 1.4397251411543286], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 224, 97.81659388646288, 0.01964372939710413], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 1, 0.4366812227074236, 8.769522052278629E-5], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 4, 1.7467248908296944, 3.5078088209114516E-4], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 1140313, 229, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 224, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 4, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 1, "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["SPIKE 05 GET /api/products/:id (2)", 161378, 33, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 32, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1, "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 03 GET /api/products/:id", 162130, 23, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 23, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 01 POST /api/login", 162878, 60, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 57, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 2, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 1, "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 04 GET /api/products?search= (2)", 161762, 31, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 31, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 07 POST /api/checkout", 160643, 30, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 30, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["SPIKE 02 GET /api/products?search=", 162452, 18, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 18, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["SPIKE 06 POST /api/cart", 161007, 34, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 33, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1, "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
