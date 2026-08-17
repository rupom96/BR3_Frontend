import axios from 'axios';
import $ from 'jquery';
export const loginWithoutLoginPage = (formData) => {

    //FormData should be:
    // {
    //     "userName": "DATABIZ",
    //     "password": "DATABIZ33305",
    //     "companyId": 1,
    //     "companyName": "STAR TECH LIMITED",
    //     "locationId": 1,
    //     "locationName": "Head office"
    // }

    // {"userName": "DATABIZ","password": "DATABIZ33305","companyId": 1,"companyName": "STAR TECH LIMITED","locationId": 1,"locationName":"Head office"}

    // {userName: "DATABIZ",password: "DATABIZ33305",companyId: 1,companyName: "STAR TECH LIMITED",locationId: 1,locationName:"Head office"}

    formData = JSON.parse(formData);

    console.log("Without login page formData OBJECT:---->");
    console.log(formData);


    // Your global function logic here
    // axios.get(`${API_BASE_URL}/API/Login/Get_UserPassMatch`, { params: formData })
    //     .then(res => {
    //         console.log("insert er axios!!")
    //         if (res.data.UserName) {
    //             console.log(res.data.UserName);

    //             var userInfo = {
    //                 UserName: res.data.UserName,
    //                 SecurityUserId: res.data.SecurityUserId,
    //                 EmployeeId: res.data.EmployeeId,
    //                 EmailAddress: res.data.EmailAddress,
    //                 CompanyName: res.data.CompanyName,
    //                 CompanyId: res.data.CompanyId,
    //                 LocationName: formData.locationName,
    //                 LocationId: res.data.LocationId,
    //                 Password: formData.password,
    //                 Ip: API_BASE_URL,

    //             };
    //             fetch(`${API_BASE_URL}/API/JournalVoucher/CheckBrFeatures?companyId=${res.data.CompanyId}`)
    //                 .then(res =>
    //                     res.json()
    //                     // console.log(res);
    //                 )
    //                 .then((data) => {
    //                     console.log("BR Feature check raw data.....");
    //                     console.log(data);
    //                     let brFeature = {};

    //                     for (let i = 0; i < data.length; i++) {
    //                         brFeature[data[i].Name] = data[i].IsAllowed;
    //                     }
    //                     console.log(brFeature);
    //                     localStorage.setItem('userInfo', JSON.stringify(userInfo));
    //                     // cacheStorage.setItem('userInfo', JSON.stringify(formData));
    //                     localStorage.setItem('brFeature', JSON.stringify(brFeature));
    //                     // sessionStorage.setItem('brFeature', JSON.stringify(brFeature));

    //                     // navigate('/journalVoucher')

    //                 })

    //         }
    //         else {
    //             toast.error(`Your User Id and Password didn't match!`);
    //             if (localStorage.getItem("userInfo") && localStorage.getItem("brFeature")) {
    //                 localStorage.removeItem('userInfo');
    //                 // sessionStorage.removeItem('userInfo');
    //                 localStorage.removeItem('userInfo');
    //                 navigate('/')
    //             }
    //         }

    //     })

    $.ajax({
        url: `${API_BASE_URL}/API/Login/Get_UserPassMatch`,
        method: 'GET',
        data: formData,
        async: false, // Set async to false
        success: function(res) {
            console.log("insert er axios!!");
            if (res.UserName) {
                console.log(res.UserName);
    
                var userInfo = {
                    UserName: res.UserName,
                    SecurityUserId: res.SecurityUserId,
                    EmployeeId: res.EmployeeId,
                    EmailAddress: res.EmailAddress,
                    CompanyName: res.CompanyName,
                    CompanyId: res.CompanyId,
                    LocationName: formData.locationName,
                    LocationId: res.LocationId,
                    Password: formData.password,
                    UserToken: res.UserToken,
                    Ip: API_BASE_URL,
                };
    
                $.ajax({
                    url: `${API_BASE_URL}/API/JournalVoucher/CheckBrFeatures?companyId=${res.CompanyId}`,
                    method: 'GET',
                    async: false, // Set async to false
                    headers: {
                        'Authorization': `Bearer ${res.UserToken}`
                    },
                    success: function(data) {
                        console.log("BR Feature check raw data.....");
                        console.log(data);
                        let brFeature = {};
    
                        for (let i = 0; i < data.length; i++) {
                            brFeature[data[i].Name] = data[i].IsAllowed;
                        }
                        console.log(brFeature);
                        localStorage.setItem('userInfo', JSON.stringify(userInfo));
                        localStorage.setItem('brFeature', JSON.stringify(brFeature));
                    },
                    error: function(xhr, textStatus, errorThrown) {
                        console.error('Error fetching data:', errorThrown);
                    }
                });
            } else {
                toast.error(`Your User Id and Password didn't match!`);
                if (localStorage.getItem("userInfo") && localStorage.getItem("brFeature")) {
                    localStorage.removeItem('userInfo');
                    localStorage.removeItem('brFeature');
                    navigate('/');
                }
            }
        },
        error: function(xhr, textStatus, errorThrown) {
            console.error('Error fetching data:', errorThrown);
        }
    });
};