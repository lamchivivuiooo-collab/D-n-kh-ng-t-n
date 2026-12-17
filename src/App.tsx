import {useState} from 'react';
import Home from './Home';
import Editor from './Editor';
export default function App(){const [id,setId]=useState<string|null>(null);
return id?<Editor id={id} onBack={()=>setId(null)}/>:<Home onOpen={setId}/>}
