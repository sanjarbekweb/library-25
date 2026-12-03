import { BookRepository } from '../repositories/BookRepository';
import { AddCopyDto, CreateBookDto, GetBooksQuery } from '../schemas/book.schema';
import { ApiError } from '../utils/ApiError';
import { User } from '@prisma/client';

export class BookService {
  private bookRepo = new BookRepository();

  async getBooks(query: GetBooksQuery) {
    const { books, total, totalPages } = await this.bookRepo.findAll(query);
    
    return {
      data: books,
      meta: {
        total,
        totalPages,
        page: query.page,
        limit: query.limit
      }
    };
  }

  async getBookById(id: string) {
    const book = await this.bookRepo.findById(id);
    if (!book) {
      throw new ApiError(404, 'This title is no longer in the catalog.', 'BOOK_NOT_FOUND');
    }
    return book;
  }

  async createBook(data: CreateBookDto, actor: User) {
    return this.bookRepo.create(data, actor);
  }

  async addCopy(bookId: string, data: AddCopyDto, actor: User) {
    if (!(await this.bookRepo.exists(bookId))) {
      throw new ApiError(404, 'This title is no longer in the catalog.', 'BOOK_NOT_FOUND');
    }
    return this.bookRepo.addCopy(bookId, data, actor);
  }
}
