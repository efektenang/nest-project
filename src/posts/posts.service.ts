import 'reflect-metadata';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Post } from './schemas/post.schema';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostsService {
  constructor(@InjectModel(Post.name) private postModel: Model<Post>) {}

  async create(createPostDto: CreatePostDto): Promise<Post> {
    const createdPost = new this.postModel(createPostDto);
    return createdPost.save();
  }

  async findAllPaginated(page: number = 1, limit: number = 15, baseUrl: string) {
    const skip = (page - 1) * limit;
    const total = await this.postModel.countDocuments().exec();
    const lastPage = Math.ceil(total / limit);
    const data = await this.postModel.find().skip(skip).limit(limit).sort({ createdAt: -1 }).exec();

    const from = total > 0 ? skip + 1 : null;
    const to = total > 0 ? Math.min(skip + limit, total) : null;

    const buildUrl = (p: number | null) => {
      if (p === null || p < 1 || p > lastPage) return null;
      return `${baseUrl}?page=${p}`;
    };

    const links: { url: string | null; label: string; active: boolean }[] = [];
    // Previous link
    links.push({
      url: page > 1 ? buildUrl(page - 1) : null,
      label: '&laquo; Previous',
      active: false,
    });

    // Page links (simplified for now to just current and neighbors)
    for (let i = 1; i <= lastPage; i++) {
        links.push({
            url: buildUrl(i),
            label: i.toString(),
            active: i === page,
        });
    }

    // Next link
    links.push({
      url: page < lastPage ? buildUrl(page + 1) : null,
      label: 'Next &raquo;',
      active: false,
    });

    return {
      current_page: page,
      data: data,
      first_page_url: buildUrl(1),
      from: from,
      last_page: lastPage,
      last_page_url: buildUrl(lastPage),
      links: links,
      next_page_url: page < lastPage ? buildUrl(page + 1) : null,
      path: baseUrl,
      per_page: limit,
      prev_page_url: page > 1 ? buildUrl(page - 1) : null,
      to: to,
      total: total,
    };
  }

  async findOne(id: string): Promise<Post> {
    const post = await this.postModel.findById(id).exec();
    if (!post) {
      throw new NotFoundException(`Post with ID "${id}" not found`);
    }
    return post;
  }

  async update(id: string, updatePostDto: UpdatePostDto): Promise<Post> {
    const updatedPost = await this.postModel
      .findByIdAndUpdate(id, updatePostDto, { new: true })
      .exec();
    if (!updatedPost) {
      throw new NotFoundException(`Post with ID "${id}" not found`);
    }
    return updatedPost;
  }

  async remove(id: string): Promise<void> {
    const result = await this.postModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Post with ID "${id}" not found`);
    }
  }
}
