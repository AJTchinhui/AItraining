document.addEventListener('DOMContentLoaded', () => {
    const sidebarLinks = document.querySelectorAll('.sidebar nav a');
    const sections = document.querySelectorAll('.dashboard-section');

    if (sidebarLinks.length > 0) {
        sidebarLinks[0].classList.add('active');
    }

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (event) => {
            event.preventDefault();

            sidebarLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            const targetId = link.getAttribute('href').substring(1);

            sections.forEach(section => {
                if (section.id === targetId) {
                    section.style.display = 'block';
                } else {
                    section.style.display = 'none';
                }
            });
        });
    });

    const uploadBtn = document.getElementById('upload-btn');
    const csvFileInput = document.getElementById('csv-file');
    const dataDisplay = document.getElementById('data-display');
    const bottleneckAnalysisSection = document.getElementById('bottleneck-analysis');

    const exportPdfBtn = document.getElementById('export-pdf');
    const exportCsvBtn = document.getElementById('export-csv');
    const exportPngBtn = document.getElementById('export-png');

    const columnMapping = {
        jobTitle: ['Job Title', 'job title', 'job_title', 'position', 'job_id'],
        applications: ['Applications', 'applications', 'Applied', 'applied', 'Total Applications', 'applicant', 'applications_all'],
        profileViews: ['Profile Views', 'profile views', 'profile_views', 'Views', 'views', 'unique_profile_views_all'],
        shortlisted: ['Shortlisted', 'shortlisted', 'Short-listed', 'short-listed'],
        rejected: ['Rejected', 'rejected'],
        hired: ['Hired', 'hired'],
        datePosted: ['Date Posted', 'date posted', 'date_posted', 'Posted Date', 'posted_date', 'job_published_date'],
        company: ['Company', 'company', 'company_id'],
        bookmarked: ['Bookmarked', 'bookmarked', 'total_bookmarks']
    };

    function findHeader(headers, aliases) {
        for (const alias of aliases) {
            if (headers.includes(alias)) {
                return alias;
            }
        }
        return null;
    }

    let jobAgeVsApplicantsChart, hiringFunnelChart;
    let bottlenecksData = {};
    let originalData = [];

    uploadBtn.addEventListener('click', () => {
        csvFileInput.click();
    });

    csvFileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
            Papa.parse(file, {
                header: true,
                dynamicTyping: true,
                complete: function(results) {
                    originalData = results.data;
                    const headers = results.meta.fields;
                    const mappedHeaders = {
                        jobTitle: findHeader(headers, columnMapping.jobTitle),
                        applications: findHeader(headers, columnMapping.applications),
                        profileViews: findHeader(headers, columnMapping.profileViews),
                        shortlisted: findHeader(headers, columnMapping.shortlisted),
                        rejected: findHeader(headers, columnMapping.rejected),
                        hired: findHeader(headers, columnMapping.hired),
                        datePosted: findHeader(headers, columnMapping.datePosted),
                        company: findHeader(headers, columnMapping.company),
                        bookmarked: findHeader(headers, columnMapping.bookmarked)
                    };

                    displaySummary(originalData, mappedHeaders);
                    bottlenecksData = detectBottlenecks(originalData, mappedHeaders);
                    displayBottlenecks(bottlenecksData, mappedHeaders);
                    createCharts(originalData, mappedHeaders);
                    const insights = generateInsights(originalData, mappedHeaders, bottlenecksData);
                    displayInsights(insights);
                }
            });
        }
    });

    exportPdfBtn.addEventListener('click', exportAsPDF);
    exportCsvBtn.addEventListener('click', exportAsCSV);
    exportPngBtn.addEventListener('click', exportChartsAsPNG);

    function displaySummary(data, mappedHeaders) {
        if (!data || data.length === 0) {
            dataDisplay.innerHTML = '<p>No data to display.</p>';
            return;
        }

        const totalJobs = data.length;
        const totalApplications = data.reduce((sum, job) => sum + (job[mappedHeaders.applications] || 0), 0);
        const totalProfileViews = data.reduce((sum, job) => sum + (job[mappedHeaders.profileViews] || 0), 0);
        const totalShortlisted = data.reduce((sum, job) => sum + (job[mappedHeaders.shortlisted] || 0), 0);
        const totalHired = data.reduce((sum, job) => sum + (job[mappedHeaders.hired] || 0), 0);
        const overallHireRate = totalApplications > 0 ? ((totalHired / totalApplications) * 100).toFixed(2) : 0;

        const uniqueCompanies = new Set(data.map(job => job[mappedHeaders.company])).size;
        const totalBookmarked = data.filter(job => job[mappedHeaders.bookmarked]).length;


        const summaryHTML = `
            <div class="summary-cards">
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-briefcase"></i></div>
                    <div class="card-value">${totalJobs}</div>
                    <div class="card-label">Total Jobs</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-building"></i></div>
                    <div class="card-value">${uniqueCompanies}</div>
                    <div class="card-label">Unique Companies</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-file-alt"></i></div>
                    <div class="card-value">${totalApplications}</div>
                    <div class="card-label">Total Applications</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-eye"></i></div>
                    <div class="card-value">${totalProfileViews}</div>
                    <div class="card-label">Profile Views</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-users"></i></div>
                    <div class="card-value">${totalShortlisted}</div>
                    <div class="card-label">Shortlisted</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-user-check"></i></div>
                    <div class="card-value">${totalHired}</div>
                    <div class="card-label">Hired</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-percent"></i></div>
                    <div class="card-value">${overallHireRate}%</div>
                    <div class="card-label">Overall Hire Rate</div>
                </div>
                <div class="card">
                    <div class="card-icon"><i class="fa-solid fa-bookmark"></i></div>
                    <div class="card-value">${totalBookmarked}</div>
                    <div class="card-label">Bookmarked</div>
                </div>
            </div>
        `;

        dataDisplay.innerHTML = summaryHTML;
    }

    function displayData(data) {
        if (!data || data.length === 0) {
            dataDisplay.innerHTML = '<p>No data to display.</p>';
            return;
        }

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');
        const headerRow = document.createElement('tr');

        const headers = Object.keys(data[0]);
        headers.forEach(headerText => {
            const th = document.createElement('th');
            th.textContent = headerText;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);

        data.forEach(rowData => {
            const row = document.createElement('tr');
            headers.forEach(header => {
                const cell = document.createElement('td');
                cell.textContent = rowData[header];
                row.appendChild(cell);
            });
            tbody.appendChild(row);
        });

        table.appendChild(thead);
        table.appendChild(tbody);
        dataDisplay.innerHTML = '';
        dataDisplay.appendChild(table);
    }

    function detectBottlenecks(data, mappedHeaders) {
        const lowProfileViews = [];
        const poorShortlistConversion = [];
        const highRejectionRate = [];
        const highAppsNoEngagement = [];

        data.forEach(job => {
            const applications = job[mappedHeaders.applications] || 0;
            const profileViews = job[mappedHeaders.profileViews] || 0;
            const shortlisted = job[mappedHeaders.shortlisted] || 0;
            const rejected = job[mappedHeaders.rejected] || 0;

            if (applications > 10 && profileViews === 0 && shortlisted === 0) {
                highAppsNoEngagement.push(job);
            } else if (applications > 0 && (profileViews / applications) < 0.1) {
                lowProfileViews.push(job);
            }

            if (profileViews > 0 && (shortlisted / profileViews) < 0.2) {
                poorShortlistConversion.push(job);
            }
            if (shortlisted > 0 && (rejected / shortlisted) > 0.5) {
                highRejectionRate.push(job);
            }
        });

        return { lowProfileViews, poorShortlistConversion, highRejectionRate, highAppsNoEngagement };
    }

    function displayBottlenecks(bottlenecks, mappedHeaders) {
        bottleneckAnalysisSection.innerHTML = '<h3><i class="fa-solid fa-filter-circle-xmark"></i> Critical Bottlenecks Detected</h3>';

        const hasBottlenecks = Object.values(bottlenecks).some(arr => arr.length > 0);
        if (!hasBottlenecks) {
            bottleneckAnalysisSection.innerHTML += '<p>No critical bottlenecks detected.</p>';
            return;
        }

        const createAndAppendBottleneck = (title, description, data, sortBy, columns) => {
            if (data.length > 0) {
                bottleneckAnalysisSection.innerHTML += `<h4>${title}</h4>`;
                bottleneckAnalysisSection.innerHTML += `<p>${description}</p>`;
                
                const sortedData = [...data].sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));
                const top20 = sortedData.slice(0, 20);

                bottleneckAnalysisSection.appendChild(createBottleneckTable(top20, columns));
            }
        };

        createAndAppendBottleneck(
            'High Applications, No Engagement',
            'These jobs have a high number of applications but have not received any profile views or shortlists. This is a critical issue that needs immediate attention. It might indicate a problem with the job title, description, or the initial screening process.',
            bottlenecks.highAppsNoEngagement,
            mappedHeaders.applications,
            [mappedHeaders.jobTitle, mappedHeaders.applications, mappedHeaders.profileViews, mappedHeaders.shortlisted]
        );

        createAndAppendBottleneck(
            'Low Profile Views',
            'These jobs have a low number of profile views compared to the number of applications. This might indicate a problem with the job title or description.',
            bottlenecks.lowProfileViews,
            mappedHeaders.applications,
            [mappedHeaders.jobTitle, mappedHeaders.applications, mappedHeaders.profileViews]
        );

        createAndAppendBottleneck(
            'Poor Shortlist Conversion',
            'These jobs have a low number of shortlisted candidates compared to the number of profile views. This might indicate a problem with the job requirements or the quality of the candidates.',
            bottlenecks.poorShortlistConversion,
            mappedHeaders.profileViews,
            [mappedHeaders.jobTitle, mappedHeaders.profileViews, mappedHeaders.shortlisted]
        );

        createAndAppendBottleneck(
            'High Rejection Rate',
            'These jobs have a high number of rejected candidates after being shortlisted. This might indicate a problem with the interview process or the salary expectations.',
            bottlenecks.highRejectionRate,
            mappedHeaders.shortlisted,
            [mappedHeaders.jobTitle, mappedHeaders.shortlisted, mappedHeaders.rejected]
        );
    }

    function createBottleneckTable(data, columns) {
        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');
        const headerRow = document.createElement('tr');

        columns.forEach(headerText => {
            const th = document.createElement('th');
            th.textContent = headerText;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);

        data.forEach(rowData => {
            const row = document.createElement('tr');
            columns.forEach(header => {
                const cell = document.createElement('td');
                cell.textContent = rowData[header];
                row.appendChild(cell);
            });
            tbody.appendChild(row);
        });

        table.appendChild(thead);
        table.appendChild(tbody);
        return table;
    }

    function generateInsights(data, mappedHeaders, bottlenecks) {
        const insights = [];

        // Funnel Conversion Rates
        const totalApplications = data.reduce((sum, job) => sum + (job[mappedHeaders.applications] || 0), 0);
        const totalProfileViews = data.reduce((sum, job) => sum + (job[mappedHeaders.profileViews] || 0), 0);
        const totalShortlisted = data.reduce((sum, job) => sum + (job[mappedHeaders.shortlisted] || 0), 0);
        const totalHired = data.reduce((sum, job) => sum + (job[mappedHeaders.hired] || 0), 0);

        const appToViewRate = totalApplications > 0 ? ((totalProfileViews / totalApplications) * 100).toFixed(2) : 0;
        const viewToShortlistRate = totalProfileViews > 0 ? ((totalShortlisted / totalProfileViews) * 100).toFixed(2) : 0;
        const shortlistToHireRate = totalShortlisted > 0 ? ((totalHired / totalShortlisted) * 100).toFixed(2) : 0;

        insights.push(`- **Funnel Conversion:** ${appToViewRate}% of applications receive a profile view. ${viewToShortlistRate}% of profile views are shortlisted. ${shortlistToHireRate}% of shortlisted candidates are hired.`);

        // Top Companies
        if (mappedHeaders.company) {
            const companyData = {};
            data.forEach(job => {
                const company = job[mappedHeaders.company];
                if (!company) return;
                if (!companyData[company]) {
                    companyData[company] = { applications: 0, hired: 0 };
                }
                companyData[company].applications += job[mappedHeaders.applications] || 0;
                companyData[company].hired += job[mappedHeaders.hired] || 0;
            });

            const sortedByApps = Object.entries(companyData).sort((a, b) => b[1].applications - a[1].applications);
            const top3ByApps = sortedByApps.slice(0, 3).map(entry => entry[0]);
            if (top3ByApps.length > 0) {
                insights.push(`- **Top Companies by Applications:** ${top3ByApps.join(', ')} are receiving the most applications.`);
            }

            const sortedByHireRate = Object.entries(companyData).sort((a, b) => {
                const rateA = a[1].applications > 0 ? a[1].hired / a[1].applications : 0;
                const rateB = b[1].applications > 0 ? b[1].hired / b[1].applications : 0;
                return rateB - rateA;
            });
            const top3ByHireRate = sortedByHireRate.slice(0, 3).map(entry => entry[0]);
            if (top3ByHireRate.length > 0) {
                insights.push(`- **Top Companies by Hire Rate:** ${top3ByHireRate.join(', ')} have the highest hire rate.`);
            }
        }

        // Bottleneck Summary
        const bottleneckSummary = Object.entries(bottlenecks)
            .filter(([key, value]) => value.length > 0)
            .map(([key, value]) => `${value.length} jobs with ${key.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
        
        if (bottleneckSummary.length > 0) {
            insights.push(`- **Bottleneck Summary:** You have ${bottleneckSummary.join(', ')}.`);
        }

        return insights;
    }

    function displayInsights(insights) {
        const insightsDisplay = document.getElementById('insights-display');
        if (!insights || insights.length === 0) {
            insightsDisplay.innerHTML = '<p>No insights generated.</p>';
            return;
        }

        const insightsHTML = `
            <ul>
                ${insights.map(insight => `<li>${insight}</li>`).join('')}
            </ul>
        `;
        insightsDisplay.innerHTML = insightsHTML;
    }

    function createCharts(data, mappedHeaders) {
        if (jobAgeVsApplicantsChart) jobAgeVsApplicantsChart.destroy();
        if (hiringFunnelChart) hiringFunnelChart.destroy();

        createJobAgeVsApplicantsChart(data, mappedHeaders);
        createHiringFunnelChart(data, mappedHeaders);
    }

    function createJobAgeVsApplicantsChart(data, mappedHeaders) {
        const jobAgeCtx = document.getElementById('jobAgeVsApplicantsChart').getContext('2d');
        if (!mappedHeaders.datePosted || !mappedHeaders.applications) {
            console.warn('Required columns for Job Age vs. Applicants chart not found.');
            return;
        }

        const today = new Date();
        const ageGroups = {
            '0-7 Days': { applicants: 0, count: 0 },
            '8-14 Days': { applicants: 0, count: 0 },
            '15-30 Days': { applicants: 0, count: 0 },
            '31+ Days': { applicants: 0, count: 0 }
        };

        data.forEach(job => {
            const postDate = new Date(job[mappedHeaders.datePosted]);
            const ageInDays = (today - postDate) / (1000 * 60 * 60 * 24);
            const applications = job[mappedHeaders.applications] || 0;

            if (ageInDays <= 7) {
                ageGroups['0-7 Days'].applicants += applications;
                ageGroups['0-7 Days'].count++;
            } else if (ageInDays <= 14) {
                ageGroups['8-14 Days'].applicants += applications;
                ageGroups['8-14 Days'].count++;
            } else if (ageInDays <= 30) {
                ageGroups['15-30 Days'].applicants += applications;
                ageGroups['15-30 Days'].count++;
            } else {
                ageGroups['31+ Days'].applicants += applications;
                ageGroups['31+ Days'].count++;
            }
        });

        const labels = Object.keys(ageGroups);
        const averageApplicants = labels.map(label => {
            const group = ageGroups[label];
            return group.count > 0 ? (group.applicants / group.count).toFixed(2) : 0;
        });

        jobAgeVsApplicantsChart = new Chart(jobAgeCtx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Average Number of Applicants',
                    data: averageApplicants,
                    backgroundColor: '#3498db'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Job Age vs. Average Applicants'
                    }
                }
            }
        });
    }

    function createHiringFunnelChart(data, mappedHeaders) {
        const funnelCtx = document.getElementById('hiringFunnelChart').getContext('2d');
        if (!mappedHeaders.applications || !mappedHeaders.profileViews || !mappedHeaders.bookmarked || !mappedHeaders.shortlisted || !mappedHeaders.hired) {
            console.warn('Required columns for hiring funnel chart not found.');
            return;
        }

        const totalApplications = data.reduce((sum, job) => sum + (job[mappedHeaders.applications] || 0), 0);
        const totalProfileViews = data.reduce((sum, job) => sum + (job[mappedHeaders.profileViews] || 0), 0);
        const totalBookmarked = data.reduce((sum, job) => sum + (job[mappedHeaders.bookmarked] || 0), 0);
        const totalShortlisted = data.reduce((sum, job) => sum + (job[mappedHeaders.shortlisted] || 0), 0);
        const totalHired = data.reduce((sum, job) => sum + (job[mappedHeaders.hired] || 0), 0);

        hiringFunnelChart = new Chart(funnelCtx, {
            type: 'bar',
            data: {
                labels: ['Applications', 'Profile Views', 'Bookmarked', 'Shortlisted', 'Hired'],
                datasets: [{
                    label: 'Number of Candidates',
                    data: [totalApplications, totalProfileViews, totalBookmarked, totalShortlisted, totalHired],
                    backgroundColor: [
                        '#3498db',
                        '#2ecc71',
                        '#f1c40f',
                        '#e67e22',
                        '#e74c3c'
                    ]
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Hiring Funnel'
                    },
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    function exportAsPDF() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.text("Hiring Funnel Analysis Report", 20, 20);

        doc.text("Bottleneck Analysis", 20, 30);
        let y = 40;

        if (bottlenecksData.highAppsNoEngagement.length > 0) {
            doc.text("High Applications, No Engagement", 20, y);
            y += 10;
            doc.autoTable({
                startY: y,
                head: [[mappedHeaders.jobTitle, mappedHeaders.applications, mappedHeaders.profileViews, mappedHeaders.shortlisted]],
                body: bottlenecksData.highAppsNoEngagement.slice(0, 20).map(job => [job[mappedHeaders.jobTitle], job[mappedHeaders.applications], job[mappedHeaders.profileViews], job[mappedHeaders.shortlisted]])
            });
            y = doc.autoTable.previous.finalY + 10;
        }

        if (bottlenecksData.lowProfileViews.length > 0) {
            doc.text("Low Profile Views", 20, y);
            y += 10;
            doc.autoTable({
                startY: y,
                head: [[mappedHeaders.jobTitle, mappedHeaders.applications, mappedHeaders.profileViews]],
                body: bottlenecksData.lowProfileViews.slice(0, 20).map(job => [job[mappedHeaders.jobTitle], job[mappedHeaders.applications], job[mappedHeaders.profileViews]])
            });
            y = doc.autoTable.previous.finalY + 10;
        }

        if (bottlenecksData.poorShortlistConversion.length > 0) {
            doc.text("Poor Shortlist Conversion", 20, y);
            y += 10;
            doc.autoTable({
                startY: y,
                head: [[mappedHeaders.jobTitle, mappedHeaders.profileViews, mappedHeaders.shortlisted]],
                body: bottlenecksData.poorShortlistConversion.slice(0, 20).map(job => [job[mappedHeaders.jobTitle], job[mappedHeaders.profileViews], job[mappedHeaders.shortlisted]])
            });
            y = doc.autoTable.previous.finalY + 10;
        }

        if (bottlenecksData.highRejectionRate.length > 0) {
            doc.text("High Rejection Rate", 20, y);
            y += 10;
            doc.autoTable({
                startY: y,
                head: [[mappedHeaders.jobTitle, mappedHeaders.shortlisted, mappedHeaders.rejected]],
                body: bottlenecksData.highRejectionRate.slice(0, 20).map(job => [job[mappedHeaders.jobTitle], job[mappedHeaders.shortlisted], job[mappedHeaders.rejected]])
            });
            y = doc.autoTable.previous.finalY + 10;
        }

        doc.addPage();
        doc.text("Performance Charts", 20, 20);
        y = 30;

        if (jobAgeVsApplicantsChart) {
            doc.addImage(jobAgeVsApplicantsChart.toBase64Image(), 'PNG', 20, y, 170, 85);
            y += 95;
        }
        if (hiringFunnelChart) {
            doc.addImage(hiringFunnelChart.toBase64Image(), 'PNG', 20, y, 170, 85);
        }

        doc.save('hiring_funnel_report.pdf');
    }

    function exportAsCSV() {
        const allBottlenecks = [
            ...bottlenecksData.lowProfileViews.map(j => ({ ...j, Bottleneck: 'Low Profile Views' })),
            ...bottlenecksData.poorShortlistConversion.map(j => ({ ...j, Bottleneck: 'Poor Shortlist Conversion' })),
            ...bottlenecksData.highRejectionRate.map(j => ({ ...j, Bottleneck: 'High Rejection Rate' }))
        ];

        if (allBottlenecks.length === 0) {
            alert('No bottleneck data to export.');
            return;
        }

        const csv = Papa.unparse(allBottlenecks);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "bottleneck_report.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function exportChartsAsPNG() {
        const charts = [
            { chart: jobAgeVsApplicantsChart, name: 'job_age_vs_applicants.png' },
            { chart: hiringFunnelChart, name: 'hiring_funnel.png' }
        ];

        charts.forEach(({ chart, name }) => {
            if (chart) {
                const link = document.createElement('a');
                link.href = chart.toBase64Image();
                link.download = name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        });
    }
});