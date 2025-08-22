
import {readFile,writeFile} from "fs/promises";
import path from "path";
import crypto from "crypto";
import express from "express";



const app = express();

app.use(express.static("public"))
app.use(express.urlencoded({extended:true}));

const Data_File = path.join("data","links.json");

const loadLinks = async ()=>{
    try {
        const data = await readFile(Data_File, "utf-8");
        if (!data.trim()) {
            return {};
        }
        try {
            return JSON.parse(data);
        } catch (parseError) {
            // If JSON is invalid, reset file and return empty object
            await writeFile(Data_File, JSON.stringify({}));
            return {};
        }
    } catch (error) {
        if (error.code === "ENOENT") {
            await writeFile(Data_File, JSON.stringify({}));
            return {};
        }
        throw error;
    }
}

const saveLinks = async (links) => {
    await writeFile(Data_File, JSON.stringify(links));
};

app.get("/", async (req,res)=>{
    try {
        const file = await readFile(path.join("views", "index.html"));
        const links = await loadLinks();

        const content = file.toString().replaceAll("{{shortened_urls}}", Object.entries(links).map(([shortCode, url]) => `<li><a href="${shortCode}"> target="_blank"${req.host}/${shortCode}</a> - ${url}</li>`).join(""));

        return res.send(content);
    } catch (error) {
        console.log(error);
        return res.status(500).send("Internal Server Error");
    }
})


app.post("/", async (req,res)=>{
    try {
        const {url, shortCode} = req.body
        const FinalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

        const links = await loadLinks();
            if(links[FinalShortCode]){
                return res.status(400).send("Conflict: Short code already exists");
            }
            links[FinalShortCode] = url;
            await saveLinks(links);
    } catch (error) {
        
    }
})

app.get("/:shortCode", async (req,res)=>{
    try {
        const {shortCode} = req.params;
        const links = await loadLinks();
        if(!links[shortCode])return res.status(404).send("Not Found");
        res.redirect(links[shortCode]);
    } catch (error) {
        return res.status(500).send("Internal Server Error");
    }
}) 

app.listen(3000, () => {
    console.log(`Server is running on http://localhost:3000`);
});