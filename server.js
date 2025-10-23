const express = require('express');
const path = require('path');
const axios = require('axios');
const cors = require('cors');
const { error } = require('console');

const app = express();
const port = 3000;
const key = "3e2d927d4f28b456c6bc662f34350957"

let publicPath= path.resolve(__dirname,"public");
app.use(express.static(publicPath));
app.use(cors());

app.get("/WeatherApp/:area", weather);

app.listen(port, () => {
    console.log(`USING PORT ${port}`)
})

function weather(req,res){
    let area = req.params.area;
    let weatherReport = {};
    let rainfall = false;
    let weatherType = null;
    let pollutants = {};
    let threeDayAvg = 0;
    let threeDayRain = 0;
    let threeDayWind = 0;
    let pokeNo = 351;
    let pokedex = '';
    let alt = false;

    axios.get(`http://api.openweathermap.org/data/2.5/forecast?q=${area}&APPID=${key}`).then(response => {
        let forecasts = response.data.list;
        let today = new Date(forecasts[0].dt * 1000)
        today.setHours(0, 0, 0, 0);
        let dateIndex = 1

        for(dateIndex;dateIndex<forecasts.length; dateIndex++){
            let temp = new Date(forecasts[dateIndex].dt * 1000)
            temp.setHours(0, 0, 0, 0);
            if(temp.getTime()!=today.getTime()){
                break;
            }
        }

        for(let i=0;i<3;i++){
            let newDate = new Date(forecasts[dateIndex].dt * 1000);
            newDate = newDate.toLocaleDateString();
            weatherReport[newDate] = {
                avgTemp: 0,
                avgWindSpeed: 0,
                totalRain: 0,
                minTemp: 1000000,
                maxTemp: -1000000
            }
            for(let time=dateIndex;time<dateIndex+8;time++){
                weatherReport[newDate].avgTemp += (forecasts[time].main.temp-273.15);
                weatherReport[newDate].avgWindSpeed += forecasts[time].wind.speed;
                if(forecasts[time].rain){
                    rainfall = true;
                    weatherReport[newDate].totalRain += forecasts[time].rain['3h'];
                }
                if(forecasts[time].main.temp<weatherReport[newDate].minTemp)
                    weatherReport[newDate].minTemp = forecasts[time].main.temp;
                if(forecasts[time].main.temp>weatherReport[newDate].maxTemp)
                    weatherReport[newDate].maxTemp = forecasts[time].main.temp;
            }
            weatherReport[newDate].avgTemp = Math.round(((weatherReport[newDate].avgTemp)/8) * 1000) / 1000;
            weatherReport[newDate].minTemp = Math.round(((weatherReport[newDate].minTemp)-273.15) * 1000) / 1000;
            weatherReport[newDate].maxTemp = Math.round(((weatherReport[newDate].maxTemp)-273.15) * 1000) / 1000;
            threeDayAvg += weatherReport[newDate].avgTemp
            weatherReport[newDate].avgWindSpeed = Math.round(((weatherReport[newDate].avgWindSpeed)/8) * 1000) / 1000;
            threeDayWind += weatherReport[newDate].avgWindSpeed
            weatherReport[newDate].totalRain = Math.round((weatherReport[newDate].totalRain) * 1000) / 1000;
            threeDayRain += weatherReport[newDate].totalRain;
            dateIndex+=8;
        }

        threeDayAvg = threeDayAvg/3;
        if(threeDayAvg<8)
            weatherType = "Cold";
        else if(threeDayAvg>24){
            weatherType = "Hot";
            if(threeDayAvg>28){
                pokeNo = 383;
                if(threeDayAvg>34){
                    alt = true
                }
            }
        }
        else
            weatherType = "Mild";

        if((threeDayRain)>5){
            pokeNo = 382
            if(threeDayRain>8){
                alt = true
            }
        }

        if((threeDayWind>15)&&((threeDayWind/2)>threeDayRain)){
            pokeNo = 384
            if(threeDayWind>18){
                alt = true
            }
        }
        console.log(pokeNo)

        let long = response.data.city.coord.lon;
        let lat = response.data.city.coord.lat;
        axios.get(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${long}&appid=${key}`).then(response => {
            pollutants = response.data.list[0].components;

            axios.get(`https://pokeapi.co/api/v2/pokemon-species/${pokeNo}`).then(response => {

                let entries = response.data.flavor_text_entries

                for(let i=0;i<entries.length;i++){
                    console.log(entries[i])
                    if(entries[i].language.name == "en"){
                        pokedex = entries[i].flavor_text;
                        break;
                    }
                }

                pokedex = pokedex.replace("\f", " ")

                res.status(200);
                res.json({
                    weatherReport: weatherReport,
                    rainfall: rainfall,
                    weatherType: weatherType,
                    pollutants: pollutants,
                    pokeNo: pokeNo,
                    pokedex: pokedex,
                    alt: alt
                });
            })
        })
    }).catch(error => {
            console.error(error);
            res.status(400);
            res.json({
                error: "Sorry! Please try a different location!"
            })
        })
}