
import { readFile, writeFile } from "fs/promises";
import {createServer} from "http";
import path from "path";
import crypto from "crypto";

const Data_File = path.join("data","links.json");


const server = createServer(async (req,res)=>{
    console.log(req.url);
    

const serveFile = async (res, filePath, contentType) => {
    try {
                const data = await readFile(filePath);
                res.writeHead(200, {"Content-Type": contentType});
                res.end(data);
            } catch (error) {
                res.writeHead(404, {"Content-Type": "text/plain"});
                res.end(
                "<h1>404 Not Found</h1>");
            }
}


const loadLinks = async ()=>{
    try {
        const data = await readFile(Data_File,"utf-8");
        return JSON.parse(data);
    } catch (error) {
        if(error.code === "ENOENT"){
            await writeFile(Data_File,JSON.stringify({}));
            return {};
        }
        throw error;
    }
}

const saveLinks = async (links) => {
    await writeFile(Data_File, JSON.stringify(links));
};

    if(req.method ==="GET"){
        if(req.url ==="/"){
            return serveFile(
                res , path.join("public","index.html"), "text/html"
            );
        } else if(req.url ==="/styles.css") {
            return serveFile(
                res , path.join("public","styles.css"), "text/css"
            );
        } else if(req.url ==="/links"){
            const links = await loadLinks();
            res.writeHead(200, {"Content-Type": "application/json"});
            return res.end(JSON.stringify(links));
        } else {
            const links = await loadLinks();
            const shortCode = req.url.slice(1);
            console.log("linkes red.", req.url);
            if(links[shortCode]){
                res.writeHead(302, {location: links[shortCode]});
                return res.end();
            }
            res.writeHead(404, {"Content-Type": "application/json"});
            return res.end("Shortened URL not found");
        }
    }
    if(req.method ==="POST" && req.url ==="/shorten"){

        const links = await loadLinks();

        let body = "";
        req.on('data', (chunk) => {
            body+=chunk
        });
        req.on('end',async ()=>{
            console.log(body)
            const {url,shortCode} = JSON.parse(body)
            if(!url){
                res.writeHead(400,{"Content-Type": "text/plain"});
                return res.end("Bad Request");
            }

            const FinalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

            if(links[FinalShortCode]) {
                res.writeHead(409, {"Content-Type": "text/plain"});
                return res.end("Conflict");
            }

            links[FinalShortCode] = url;
            await saveLinks(links);

            res.writeHead(200, {"Content-Type": "application/json"});
            return res.end(JSON.stringify({ shortCode: FinalShortCode }));
        });
    }
});
server.listen(3000, () => {
    console.log(`Server is running on http://localhost:3000`);
});