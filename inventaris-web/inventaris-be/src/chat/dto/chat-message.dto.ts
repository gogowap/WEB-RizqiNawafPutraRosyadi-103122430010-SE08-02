import { IsIn, IsString, Length, Matches } from 'class-validator';

export class ChatMessageDto {
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @Length(1, 1000)
  @Matches(/\S/)
  content!: string;
}
