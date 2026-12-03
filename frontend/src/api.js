import axios from 'axios';
export const authApi=axios.create({baseURL:'http://localhost:8081/api'});
export const bookApi=axios.create({baseURL:'http://localhost:8082/api'});
export const borrowApi=axios.create({baseURL:'http://localhost:8083/api'});
