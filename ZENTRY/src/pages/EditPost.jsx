import {useSelector} from "react-redux";
import React, {useEffect, useState} from 'react'
import {Container, PostForm} from '../components'
import appwriteService from "../appwrite/config";
import { useNavigate,  useParams } from 'react-router-dom';

function EditPost() {
    const [post, setPosts] = useState(null)
    const {slug} = useParams()
    const navigate = useNavigate()
    const uid = useSelector(s=>s.auth.userData?.$id)

    useEffect(() => {
        if (slug) {
            appwriteService.getPost(slug).then((post) => {
                if (post && post.userID === uid) {
                    setPosts(post)
                } else navigate("/",{replace:true})
            })
        } else {
            navigate('/')
        }
    }, [slug, navigate,uid])
  return post ? (
    <div className='py-8'>
        <Container>
            <PostForm post={post} />
        </Container>
    </div>
  ) : null
}

export default EditPost