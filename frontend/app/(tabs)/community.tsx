import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Image,
  Alert 
} from 'react-native';
import { 
  Plus, 
  Heart, 
  MessageCircle, 
  Share, 
  Camera,
  Send 
} from 'lucide-react-native';
import { useLanguage } from '@/hooks/useLanguage';
import { CommunityPost } from '@/types';

export default function CommunityScreen() {
  const { t } = useLanguage();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostText, setNewPostText] = useState('');

  React.useEffect(() => {
    const mockPosts: CommunityPost[] = [
      {
        id: '1',
        userId: 'user1',
        userName: 'Ravi Singh',
        content: 'Just harvested my wheat crop! Got 25 quintals per acre using organic methods. Happy to share techniques with fellow farmers.',
        images: ['https://images.pexels.com/photos/2255935/pexels-photo-2255935.jpeg'],
        likes: 15,
        comments: [
          {
            id: '1',
            userId: 'user2',
            userName: 'Preet Kaur',
            content: 'Congratulations! Can you share your organic fertilizer recipe?',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          }
        ],
        createdAt: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        id: '2',
        userId: 'user2',
        userName: 'Preet Kaur',
        content: 'Spotted some unusual spots on my tomato leaves. Anyone know what this could be? Should I be worried?',
        images: ['https://images.pexels.com/photos/9301261/pexels-photo-9301261.jpeg'],
        likes: 8,
        comments: [
          {
            id: '2',
            userId: 'user3',
            userName: 'Amit Sharma',
            content: 'Looks like early blight. Apply copper fungicide spray immediately.',
            createdAt: new Date(Date.now() - 1800000).toISOString(),
          }
        ],
        createdAt: new Date(Date.now() - 14400000).toISOString(),
      },
      {
        id: '3',
        userId: 'user3',
        userName: 'Amit Sharma',
        content: 'Market prices for onions are really good this week in Ludhiana mandi. ₹30/kg wholesale. Anyone else getting similar rates?',
        likes: 12,
        comments: [],
        createdAt: new Date(Date.now() - 21600000).toISOString(),
      },
    ];
    setPosts(mockPosts);
  }, []);

  const handleCreatePost = () => {
    if (!newPostText.trim()) {
      Alert.alert('Error', 'Please enter some content for your post');
      return;
    }

    const newPost: CommunityPost = {
      id: Date.now().toString(),
      userId: 'currentUser',
      userName: 'You',
      content: newPostText,
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
    };

    setPosts([newPost, ...posts]);
    setNewPostText('');
    setShowCreatePost(false);
  };

  const handleLike = (postId: string) => {
    setPosts(posts.map(post => 
      post.id === postId 
        ? { ...post, likes: post.likes + 1 }
        : post
    ));
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const postDate = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - postDate.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('community')}</Text>
        <TouchableOpacity 
          style={styles.createButton}
          onPress={() => setShowCreatePost(true)}
        >
          <Plus size={24} color="white" />
        </TouchableOpacity>
      </View>

      {showCreatePost && (
        <View style={styles.createPostSection}>
          <TextInput
            style={styles.postInput}
            placeholder="Share your farming experience, ask questions..."
            placeholderTextColor="#888"
            multiline
            value={newPostText}
            onChangeText={setNewPostText}
          />
          <View style={styles.createActions}>
            <TouchableOpacity style={styles.imageButton}>
              <Camera size={20} color="#4CAF50" />
            </TouchableOpacity>
            <View style={styles.createButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setShowCreatePost(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.postButton}
                onPress={handleCreatePost}
              >
                <Send size={16} color="white" />
                <Text style={styles.postButtonText}>Post</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <ScrollView style={styles.postsContainer}>
        {posts.map((post) => (
          <View key={post.id} style={styles.postCard}>
            <View style={styles.postHeader}>
              <View style={styles.userInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{post.userName.charAt(0)}</Text>
                </View>
                <View>
                  <Text style={styles.userName}>{post.userName}</Text>
                  <Text style={styles.postTime}>{formatTimeAgo(post.createdAt)}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.postContent}>{post.content}</Text>

            {post.images && post.images.length > 0 && (
              <View style={styles.imageContainer}>
                <Image source={{ uri: post.images[0] }} style={styles.postImage} />
              </View>
            )}

            <View style={styles.postActions}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => handleLike(post.id)}
              >
                <Heart size={20} color="#E57373" />
                <Text style={styles.actionText}>{post.likes}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton}>
                <MessageCircle size={20} color="#aaa" />
                <Text style={styles.actionText}>{post.comments.length}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionButton}>
                <Share size={20} color="#aaa" />
                <Text style={styles.actionText}>Share</Text>
              </TouchableOpacity>
            </View>

            {post.comments.length > 0 && (
              <View style={styles.commentsSection}>
                {post.comments.map((comment) => (
                  <View key={comment.id} style={styles.comment}>
                    <Text style={styles.commentUser}>{comment.userName}</Text>
                    <Text style={styles.commentText}>{comment.content}</Text>
                    <Text style={styles.commentTime}>{formatTimeAgo(comment.createdAt)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // dark background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 20,
    backgroundColor: '#1E1E1E', // dark surface
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  createButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 20,
    padding: 8,
  },
  createPostSection: {
    backgroundColor: '#1E1E1E',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  postInput: {
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
    color: '#fff',
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  imageButton: {
    padding: 8,
  },
  createButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  cancelButtonText: {
    color: '#aaa',
    fontSize: 14,
  },
  postButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  postButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  postsContainer: {
    flex: 1,
  },
  postCard: {
    backgroundColor: '#1E1E1E',
    marginBottom: 8,
    padding: 16,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  postTime: {
    fontSize: 12,
    color: '#aaa',
  },
  postContent: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 22,
    marginBottom: 12,
  },
  imageContainer: {
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#aaa',
  },
  commentsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  comment: {
    marginBottom: 8,
  },
  commentUser: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  commentText: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 2,
  },
  commentTime: {
    fontSize: 12,
    color: '#666',
  },
});
