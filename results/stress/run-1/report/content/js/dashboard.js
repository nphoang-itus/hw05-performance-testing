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

    var data = {"OkPercent": 99.33570776269481, "KoPercent": 0.664292237305186};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9804803355471381, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [0.9852435504718735, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 02 GET /api/products?search="], "isController": false}, {"data": [0.9498272225081021, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9846791729106475, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 07 POST /api/checkout"], "isController": false}, {"data": [0.9854236132696601, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 03 GET /api/products/:id"], "isController": false}, {"data": [0.9935141676588989, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [0.980600743172809, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 01 POST /api/login"], "isController": false}, {"data": [0.985227212471499, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 3978219, 26427, 0.664292237305186, 62.46620560608103, 0, 6355, 44.0, 680.0, 1000.0, 1049.0, 4911.866604109048, 13558.469014976017, 1202.8152688884397], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 6.2, 3, 14, 4.0, 14.0, 14.0, 14.0, 6.119951040391677, 1.8766256119951041, 1.4164339810281519], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 3.8, 1, 9, 2.0, 9.0, 9.0, 9.0, 6.142506142506142, 2.051501074938575, 1.4216542536855037], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 564770, 1217, 0.2154859500327567, 64.72981213591333, 0, 6337, 71.0, 879.0, 1041.0, 1503.9900000000016, 785.6051901660596, 411.0151886224645, 127.65841862953785], "isController": false}, {"data": ["CANARY 02 GET /api/products?search=", 133, 0, 0.0, 0.9699248120300752, 0, 3, 1.0, 2.0, 2.0, 3.0, 1.540064844835572, 13.27458956331056, 0.26586337352362205], "isController": false}, {"data": ["01 POST /api/login", 586882, 20244, 3.449415725818819, 72.6805644064745, 0, 6355, 69.0, 915.0, 1188.9500000000007, 2503.9900000000016, 815.1704979512466, 561.5733148243801, 180.62225729651362], "isController": false}, {"data": ["CANARY 04 GET /api/products?search= (2)", 127, 0, 0.0, 1.196850393700787, 0, 4, 1.0, 2.0, 3.0, 3.719999999999999, 1.5098377221660821, 13.859362461362421, 0.26047858586459016], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 565211, 987, 0.17462505152942884, 66.04881539814308, 0, 6341, 69.0, 894.0, 1045.0, 1504.0, 785.7978014216935, 6715.550721658321, 135.3759115631469], "isController": false}, {"data": ["CANARY 07 POST /api/checkout", 117, 0, 0.0, 1.7692307692307696, 0, 4, 1.0, 4.0, 4.0, 4.0, 1.510340020137867, 0.4675564320153358, 0.6269887757209615], "isController": false}, {"data": ["02 GET /api/products?search=", 566224, 356, 0.06287264404193393, 67.41621160530262, 0, 5877, 72.0, 922.0, 1109.9500000000007, 1512.9900000000016, 786.6669630551727, 6684.21137243349, 135.75605764631985], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 3.6, 1, 8, 2.0, 8.0, 8.0, 8.0, 6.134969325153374, 1.881230828220859, 1.419909892638037], "isController": false}, {"data": ["CANARY 03 GET /api/products/:id", 131, 0, 0.0, 0.6106870229007633, 0, 2, 1.0, 1.0, 2.0, 2.0, 1.527180312197624, 0.7896837366954617, 0.24861763222933353], "isController": false}, {"data": ["06 POST /api/cart", 564384, 1422, 0.25195611498554177, 25.965163789192957, 0, 5017, 25.0, 308.0, 484.9500000000007, 782.9900000000016, 785.2910974628979, 229.5517845346907, 322.2978951773112], "isController": false}, {"data": ["07 POST /api/checkout", 564068, 1514, 0.26840735514157865, 73.53197132260566, 0, 5900, 81.0, 964.0, 1111.0, 1512.0, 785.1256119135408, 247.20014512938047, 324.8679797514382], "isController": false}, {"data": ["CANARY 01 POST /api/login", 135, 0, 0.0, 1.1851851851851847, 0, 3, 1.0, 2.0, 3.0, 3.0, 1.5277714906523019, 0.9638089677357294, 0.3506116213899325], "isController": false}, {"data": ["03 GET /api/products/:id", 565770, 687, 0.12142743517683864, 66.55592201778083, 0, 6015, 69.0, 903.0, 1087.9500000000007, 1514.9900000000016, 786.2459420998799, 409.6698334341439, 127.89363693988471], "isController": false}, {"data": ["CANARY 05 GET /api/products/:id (2)", 124, 0, 0.0, 0.6612903225806451, 0, 2, 1.0, 1.0, 2.0, 2.0, 1.5320936554024833, 0.7974908491381973, 0.24947681781676653], "isController": false}, {"data": ["CANARY 06 POST /api/cart", 123, 0, 0.0, 0.7073170731707316, 0, 2, 1.0, 2.0, 2.0, 2.0, 1.5329777157385713, 0.44013227385462883, 0.6326308094246971], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 3.4, 1, 6, 4.0, 6.0, 6.0, 6.0, 6.172839506172839, 2.061631944444444, 1.4166184413580245], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 22218, 84.07310704960835, 0.5584911237918274], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 2677, 10.129791501116282, 0.06729141859711595], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 69, 0.26109660574412535, 0.0017344444838255512], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1463, 5.536004843531237, 0.03677525043241712], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 3978219, 26427, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 22218, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 2677, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1463, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 69, "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 564770, 1217, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 994, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 157, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 65, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["01 POST /api/login", 586882, 20244, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 17127, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 1976, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 1082, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 59, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 565211, 987, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 811, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 107, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 68, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["02 GET /api/products?search=", 566224, 356, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 302, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 34, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 19, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["06 POST /api/cart", 564384, 1422, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1160, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 167, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 95, "", "", "", ""], "isController": false}, {"data": ["07 POST /api/checkout", 564068, 1514, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1250, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 169, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 89, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 6, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["03 GET /api/products/:id", 565770, 687, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 574, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 67, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 45, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 1, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
